import { eq } from "drizzle-orm";
import { beforeAll, describe, expect, it } from "vitest";
import type { Database } from "@/server/db";
import { users } from "@/server/db/schema";
import {
  getEmailOtpStatus,
  issueEmailOtp,
  OTP_MAX_ATTEMPTS,
  OTP_RESEND_SECONDS,
  OTP_TTL_MINUTES,
  verifyEmailOtp,
} from "@/server/services/email-otp";
import type { MailMessage } from "@/server/services/mailer";
import { createTestDb } from "../../../test/helpers/test-db";

let db: Database;
/** อีเมลที่ "ส่ง" ไป (ตัวส่งปลอม เก็บไว้ดูรหัส) */
const sent: MailMessage[] = [];
const fakeSend = async (m: MailMessage) => {
  sent.push(m);
};
const lastCode = () => sent.at(-1)!.subject.match(/\d{6}/)![0];

async function newUser(email: string) {
  const [u] = await db.insert(users).values({ email, fullName: "ทดสอบ OTP" }).returning({ id: users.id });
  return u.id;
}

beforeAll(async () => {
  db = await createTestDb();
}, 30_000);

describe("email OTP", () => {
  it("ส่งรหัส 6 หลักทางอีเมล → กรอกถูก → ยืนยันอีเมลแล้ว", async () => {
    const userId = await newUser("otp1@example.com");
    const now = new Date("2026-11-20T05:00:00Z");
    expect(await issueEmailOtp(db, { userId, email: "otp1@example.com", fullName: "ทดสอบ", sendMail: fakeSend, now })).toEqual({ ok: true });
    expect(sent.at(-1)!.to).toBe("otp1@example.com");

    expect(await verifyEmailOtp(db, { userId, code: lastCode(), now })).toEqual({ ok: true });
    const [u] = await db.select({ v: users.emailVerifiedAt }).from(users).where(eq(users.id, userId));
    expect(u.v).toBeInstanceOf(Date);

    // ยืนยันแล้ว → ขอรหัสใหม่ไม่ได้
    expect((await issueEmailOtp(db, { userId, email: "otp1@example.com", fullName: "ทดสอบ", sendMail: fakeSend })).ok).toBe(false);
  });

  it("ขอรหัสใหม่ภายใน 60 วินาที → tooSoon / รหัสเก่าใช้ไม่ได้หลังขอใหม่", async () => {
    const userId = await newUser("otp2@example.com");
    const t0 = new Date("2026-11-20T06:00:00Z");
    await issueEmailOtp(db, { userId, email: "otp2@example.com", fullName: "ทดสอบ", sendMail: fakeSend, now: t0 });
    const oldCode = lastCode();

    const soon = await issueEmailOtp(db, { userId, email: "otp2@example.com", fullName: "ทดสอบ", sendMail: fakeSend, now: new Date(t0.getTime() + 10_000) });
    expect(soon).toMatchObject({ ok: false, error: "tooSoon", retryAfterSeconds: 50 });

    const t1 = new Date(t0.getTime() + 61_000);
    await issueEmailOtp(db, { userId, email: "otp2@example.com", fullName: "ทดสอบ", sendMail: fakeSend, now: t1 });
    const newCode = lastCode();
    if (oldCode !== newCode) {
      expect(await verifyEmailOtp(db, { userId, code: oldCode, now: t1 })).toEqual({ ok: false, error: "invalidCode" });
    }
    expect(await verifyEmailOtp(db, { userId, code: newCode, now: t1 })).toEqual({ ok: true });
  });

  it(`หมดอายุหลัง ${OTP_TTL_MINUTES} นาที`, async () => {
    const userId = await newUser("otp3@example.com");
    const t0 = new Date("2026-11-20T07:00:00Z");
    await issueEmailOtp(db, { userId, email: "otp3@example.com", fullName: "ทดสอบ", sendMail: fakeSend, now: t0 });
    const late = new Date(t0.getTime() + (OTP_TTL_MINUTES * 60 + 1) * 1000);
    expect(await verifyEmailOtp(db, { userId, code: lastCode(), now: late })).toEqual({ ok: false, error: "expired" });
  });

  it(`กรอกผิด ${OTP_MAX_ATTEMPTS} ครั้ง → ต้องขอรหัสใหม่ (แม้รหัสถูกก็ไม่รับ)`, async () => {
    const userId = await newUser("otp4@example.com");
    const t0 = new Date("2026-11-20T08:00:00Z");
    await issueEmailOtp(db, { userId, email: "otp4@example.com", fullName: "ทดสอบ", sendMail: fakeSend, now: t0 });
    const code = lastCode();
    const wrong = code === "000000" ? "111111" : "000000";
    for (let i = 0; i < OTP_MAX_ATTEMPTS - 1; i++) {
      expect(await verifyEmailOtp(db, { userId, code: wrong, now: t0 })).toEqual({ ok: false, error: "invalidCode" });
    }
    expect(await verifyEmailOtp(db, { userId, code: wrong, now: t0 })).toEqual({ ok: false, error: "tooManyAttempts" });
    expect(await verifyEmailOtp(db, { userId, code, now: t0 })).toEqual({ ok: false, error: "tooManyAttempts" });
  });

  it("ส่งอีเมลไม่สำเร็จ → sendFailed และกดขอใหม่ได้ทันที (ไม่ติดเวลารอ)", async () => {
    const userId = await newUser("otp5@example.com");
    const t0 = new Date("2026-11-20T09:00:00Z");
    const failing = async () => {
      throw new Error("SMTP down");
    };
    expect(await issueEmailOtp(db, { userId, email: "otp5@example.com", fullName: "ทดสอบ", sendMail: failing, now: t0 })).toEqual({ ok: false, error: "sendFailed" });
    expect(await issueEmailOtp(db, { userId, email: "otp5@example.com", fullName: "ทดสอบ", sendMail: fakeSend, now: new Date(t0.getTime() + 1000) })).toEqual({ ok: true });
  });

  it("getEmailOtpStatus: คืน cooldown และสถานะรหัสที่ยังใช้ได้ตามจริง", async () => {
    const userId = await newUser("otp6@example.com");
    const t0 = new Date("2026-11-20T10:00:00Z");
    const expectedExpiry1 = new Date(t0.getTime() + OTP_TTL_MINUTES * 60_000);

    // ยังไม่เคยออกรหัส
    expect(await getEmailOtpStatus(db, userId, t0)).toEqual({
      hasActiveOtp: false,
      cooldownSeconds: 0,
      expiresAt: null,
    });

    // ออกรหัสแล้ว → ผ่านไป 10 วินาที: ยัง active และเหลือ cooldown 50 วินาที
    await issueEmailOtp(db, { userId, email: "otp6@example.com", fullName: "ทดสอบ", sendMail: fakeSend, now: t0 });
    expect(await getEmailOtpStatus(db, userId, new Date(t0.getTime() + 10_000))).toEqual({
      hasActiveOtp: true,
      cooldownSeconds: OTP_RESEND_SECONDS - 10,
      expiresAt: expectedExpiry1,
    });

    // ผ่านไป 61 วินาที (ยังไม่ถึง 10 นาที): ยัง active และ cooldown = 0
    expect(await getEmailOtpStatus(db, userId, new Date(t0.getTime() + 61_000))).toEqual({
      hasActiveOtp: true,
      cooldownSeconds: 0,
      expiresAt: expectedExpiry1,
    });

    // เลย 10 นาที: หมดอายุแล้ว hasActiveOtp = false
    const afterExpiry = new Date(t0.getTime() + (OTP_TTL_MINUTES * 60 + 1) * 1000);
    expect(await getEmailOtpStatus(db, userId, afterExpiry)).toEqual({
      hasActiveOtp: false,
      cooldownSeconds: 0,
      expiresAt: expectedExpiry1,
    });

    // ออกรหัสใหม่แล้วกรอกผิดจนครบ OTP_MAX_ATTEMPTS → hasActiveOtp = false
    const t2 = new Date(afterExpiry.getTime() + 1000);
    const expectedExpiry2 = new Date(t2.getTime() + OTP_TTL_MINUTES * 60_000);
    await issueEmailOtp(db, { userId, email: "otp6@example.com", fullName: "ทดสอบ", sendMail: fakeSend, now: t2 });
    const code = lastCode();
    const wrong = code === "000000" ? "111111" : "000000";
    for (let i = 0; i < OTP_MAX_ATTEMPTS; i++) {
      await verifyEmailOtp(db, { userId, code: wrong, now: t2 });
    }
    expect(await getEmailOtpStatus(db, userId, new Date(t2.getTime() + 15_000))).toEqual({
      hasActiveOtp: false,
      cooldownSeconds: OTP_RESEND_SECONDS - 15,
      expiresAt: expectedExpiry2,
    });
  });
});
