// OTP ยืนยันอีเมลตอนสมัครสมาชิก: ออกรหัส 6 หลัก ส่งทางอีเมล และตรวจรหัส
import "server-only";
import { createHash, randomInt, timingSafeEqual } from "node:crypto";
import { and, desc, eq, gte, sql } from "drizzle-orm";
import type { Database } from "@/server/db";
import { emailOtps, users } from "@/server/db/schema";
import type { SendMail } from "@/server/services/mailer";

export const OTP_TTL_MINUTES = 10;
export const OTP_MAX_ATTEMPTS = 5;
/** ขอรหัสใหม่ได้ทุก ๆ กี่วินาที */
export const OTP_RESEND_SECONDS = 60;
/** ขอรหัสได้สูงสุดกี่ครั้งต่อชั่วโมง (กันส่งอีเมลรัว ๆ จนโควตา Gmail หมด) */
export const OTP_MAX_PER_HOUR = 5;

function hashCode(userId: string, code: string) {
  return createHash("sha256").update(`${userId}:${code}`).digest("hex");
}

export type IssueOtpResult =
  | { ok: true }
  | { ok: false; error: "alreadyVerified" | "tooSoon" | "tooMany" | "sendFailed"; retryAfterSeconds?: number };

/** ออกรหัสใหม่และส่งอีเมล (รหัสเก่าของผู้ใช้คนนี้ใช้ไม่ได้อีก) */
export async function issueEmailOtp(
  db: Database,
  input: { userId: string; email: string; fullName: string; sendMail: SendMail; now?: Date }
): Promise<IssueOtpResult> {
  const now = input.now ?? new Date();

  const [user] = await db.select({ verifiedAt: users.emailVerifiedAt }).from(users).where(eq(users.id, input.userId));
  if (user?.verifiedAt) return { ok: false, error: "alreadyVerified" };

  const [latest] = await db
    .select({ createdAt: emailOtps.createdAt })
    .from(emailOtps)
    .where(eq(emailOtps.userId, input.userId))
    .orderBy(desc(emailOtps.createdAt))
    .limit(1);
  if (latest) {
    const waited = (now.getTime() - latest.createdAt.getTime()) / 1000;
    if (waited < OTP_RESEND_SECONDS) {
      return { ok: false, error: "tooSoon", retryAfterSeconds: Math.ceil(OTP_RESEND_SECONDS - waited) };
    }
  }
  const [{ n }] = await db
    .select({ n: sql<number>`count(*)::int` })
    .from(emailOtps)
    .where(and(eq(emailOtps.userId, input.userId), gte(emailOtps.createdAt, new Date(now.getTime() - 60 * 60 * 1000))));
  if (Number(n) >= OTP_MAX_PER_HOUR) return { ok: false, error: "tooMany" };

  const code = String(randomInt(0, 1_000_000)).padStart(6, "0");
  await db.insert(emailOtps).values({
    userId: input.userId,
    codeHash: hashCode(input.userId, code),
    expiresAt: new Date(now.getTime() + OTP_TTL_MINUTES * 60 * 1000),
    createdAt: now,
  });

  try {
    await input.sendMail({
      to: input.email,
      subject: `รหัสยืนยันอีเมล ${code} · ENG Polo`,
      text: `สวัสดีคุณ ${input.fullName}\n\nรหัสยืนยันอีเมลของคุณคือ ${code}\nรหัสนี้ใช้ได้ ${OTP_TTL_MINUTES} นาที\n\nถ้าคุณไม่ได้สมัครสมาชิกเว็บสั่งจองเสื้อโปโลสำนักวิชาวิศวกรรมศาสตร์ มทส. ไม่ต้องทำอะไร\n`,
      html: `<div style="font-family:sans-serif;max-width:480px;margin:auto;padding:24px;color:#1B1617">
  <p style="margin:0 0 8px">สวัสดีคุณ ${escapeHtml(input.fullName)}</p>
  <p style="margin:0 0 16px">รหัสยืนยันอีเมลสำหรับสมัครสมาชิกเว็บสั่งจองเสื้อโปโลสำนักวิชาวิศวกรรมศาสตร์ มทส.</p>
  <p style="margin:0 0 16px;font-size:32px;font-weight:700;letter-spacing:8px;color:#800020">${code}</p>
  <p style="margin:0 0 4px;color:#5C5456">รหัสนี้ใช้ได้ ${OTP_TTL_MINUTES} นาที</p>
  <p style="margin:0;color:#877E80;font-size:13px">ถ้าคุณไม่ได้สมัครสมาชิก ไม่ต้องทำอะไร</p>
</div>`,
    });
  } catch (error) {
    console.error("send OTP email failed", error);
    // ส่งไม่สำเร็จ → ลบรหัสที่เพิ่งออก จะได้กดขอใหม่ได้ทันทีโดยไม่ติดเวลารอ
    await db.delete(emailOtps).where(and(eq(emailOtps.userId, input.userId), eq(emailOtps.createdAt, now)));
    return { ok: false, error: "sendFailed" };
  }
  console.info(`[email-otp] ส่งรหัสไปที่ ${input.email} แล้ว`);
  return { ok: true };
}

export type EmailOtpStatus = {
  /** true = มีรหัสล่าสุดที่ยังไม่หมดอายุและยังกรอกผิดไม่ครบโควตา */
  hasActiveOtp: boolean;
  /** จำนวนวินาทีที่ต้องรอก่อนกด "ส่งรหัสอีกครั้ง" (0 = กดส่งได้ทันที) */
  cooldownSeconds: number;
  expiresAt: Date | null;
};

/** ตรวจสถานะ OTP ล่าสุดของผู้ใช้ (ใช้คำนวณเวลา cooldown จริงและเช็กว่าต้องส่งรหัสใหม่ไหมตอนกลับมาล็อกอิน) */
export async function getEmailOtpStatus(
  db: Database,
  userId: string,
  now: Date = new Date(),
): Promise<EmailOtpStatus> {
  const [latest] = await db
    .select({
      createdAt: emailOtps.createdAt,
      expiresAt: emailOtps.expiresAt,
      attempts: emailOtps.attempts,
    })
    .from(emailOtps)
    .where(eq(emailOtps.userId, userId))
    .orderBy(desc(emailOtps.createdAt))
    .limit(1);

  if (!latest) {
    return { hasActiveOtp: false, cooldownSeconds: 0, expiresAt: null };
  }

  const elapsedSeconds = (now.getTime() - latest.createdAt.getTime()) / 1000;
  const cooldownSeconds = Math.max(0, Math.ceil(OTP_RESEND_SECONDS - elapsedSeconds));
  const hasActiveOtp =
    latest.expiresAt.getTime() > now.getTime() && latest.attempts < OTP_MAX_ATTEMPTS;

  return { hasActiveOtp, cooldownSeconds, expiresAt: latest.expiresAt };
}

export type VerifyOtpResult =
  | { ok: true }
  | { ok: false; error: "invalidCode" | "expired" | "tooManyAttempts" | "noCode" };

/** ตรวจรหัสที่ผู้ใช้กรอก (ใช้ได้เฉพาะรหัสล่าสุด) ถูก → บันทึกว่ายืนยันอีเมลแล้ว */
export async function verifyEmailOtp(
  db: Database,
  input: { userId: string; code: string; now?: Date }
): Promise<VerifyOtpResult> {
  const now = input.now ?? new Date();
  const code = input.code.replace(/\D/g, "");

  return db.transaction(async (tx) => {
    const [otp] = await tx
      .select()
      .from(emailOtps)
      .where(eq(emailOtps.userId, input.userId))
      .orderBy(desc(emailOtps.createdAt))
      .limit(1)
      .for("update");

    if (!otp) return { ok: false, error: "noCode" } as const;
    if (otp.attempts >= OTP_MAX_ATTEMPTS) return { ok: false, error: "tooManyAttempts" } as const;
    if (otp.expiresAt.getTime() <= now.getTime()) return { ok: false, error: "expired" } as const;

    const expected = Buffer.from(otp.codeHash, "hex");
    const actual = Buffer.from(hashCode(input.userId, code), "hex");
    if (code.length !== 6 || !timingSafeEqual(expected, actual)) {
      await tx.update(emailOtps).set({ attempts: otp.attempts + 1 }).where(eq(emailOtps.id, otp.id));
      return otp.attempts + 1 >= OTP_MAX_ATTEMPTS
        ? ({ ok: false, error: "tooManyAttempts" } as const)
        : ({ ok: false, error: "invalidCode" } as const);
    }

    await tx.update(users).set({ emailVerifiedAt: now }).where(eq(users.id, input.userId));
    await tx.delete(emailOtps).where(eq(emailOtps.userId, input.userId));
    return { ok: true } as const;
  });
}

function escapeHtml(value: string) {
  return value.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);
}
