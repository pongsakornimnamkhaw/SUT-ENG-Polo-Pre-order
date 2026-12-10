import { eq } from "drizzle-orm";
import { beforeAll, describe, expect, it } from "vitest";
import type { Database } from "@/server/db";
import { emailOtps, orders, sessions, users } from "@/server/db/schema";
import { issueEmailOtp } from "@/server/services/email-otp";
import {
  deleteUnverifiedStudentAccount,
  registerStudentAccount,
} from "@/server/services/registration";
import { createTestDb } from "../../../test/helpers/test-db";

let db: Database;
const noopSend = async () => {};

beforeAll(async () => {
  db = await createTestDb();
}, 30_000);

describe("registerStudentAccount", () => {
  it("สมัครปกติ: เปิด OTP → emailVerifiedAt = null / ปิด OTP → ยืนยันทันที", async () => {
    const now = new Date("2026-12-08T10:00:00Z");

    const r1 = await registerStudentAccount(db, {
      fullName: "นักศึกษา ทดสอบ 1",
      studentId: "B6800001",
      phone: "0810000001",
      email: "reg1@g.sut.ac.th",
      passwordHash: "hash1",
      requireEmailVerification: true,
      now,
    });
    expect(r1.ok).toBe(true);
    if (r1.ok) {
      const [u] = await db.select().from(users).where(eq(users.id, r1.userId));
      expect(u.emailVerifiedAt).toBeNull();
      expect(u.studentId).toBe("B6800001");
    }

    const r2 = await registerStudentAccount(db, {
      fullName: "นักศึกษา ทดสอบ 2",
      studentId: "B6800002",
      phone: "0810000002",
      email: "reg2@g.sut.ac.th",
      passwordHash: "hash2",
      requireEmailVerification: false,
      now,
    });
    expect(r2.ok).toBe(true);
    if (r2.ok) {
      const [u] = await db.select().from(users).where(eq(users.id, r2.userId));
      expect(u.emailVerifiedAt).toBeInstanceOf(Date);
    }
  });

  it("ซ้ำกับบัญชีที่ยืนยันอีเมลแล้ว (ทั้งอีเมลหรือรหัสนักศึกษา) → duplicate และไม่แก้ข้อมูลเดิม", async () => {
    const [verified] = await db
      .insert(users)
      .values({
        fullName: "ยืนยันแล้ว",
        studentId: "B6800010",
        phone: "0810000010",
        email: "verified10@g.sut.ac.th",
        passwordHash: "orig-hash",
        emailVerifiedAt: new Date("2026-12-08T09:00:00Z"),
      })
      .returning({ id: users.id });

    // ซ้ำอีเมล
    const dupEmail = await registerStudentAccount(db, {
      fullName: "คนอื่น",
      studentId: "B6800011",
      phone: "0810000011",
      email: "verified10@g.sut.ac.th",
      passwordHash: "new-hash",
      requireEmailVerification: true,
    });
    expect(dupEmail).toEqual({ ok: false, error: "duplicate" });

    // ซ้ำรหัสนักศึกษา
    const dupSid = await registerStudentAccount(db, {
      fullName: "คนอื่น",
      studentId: "B6800010",
      phone: "0810000012",
      email: "other10@g.sut.ac.th",
      passwordHash: "new-hash",
      requireEmailVerification: true,
    });
    expect(dupSid).toEqual({ ok: false, error: "duplicate" });

    const [after] = await db.select().from(users).where(eq(users.id, verified.id));
    expect(after.fullName).toBe("ยืนยันแล้ว");
    expect(after.passwordHash).toBe("orig-hash");
  });

  it("ซ้ำกับบัญชีแอดมิน (แม้ emailVerifiedAt = null) → duplicate", async () => {
    await db.insert(users).values({
      fullName: "แอดมินทดสอบ",
      email: "admin-unverified@sut.ac.th",
      role: "admin",
      adminScope: "finance",
      emailVerifiedAt: null,
    });

    const result = await registerStudentAccount(db, {
      fullName: "นักศึกษาปลอม",
      studentId: "B6800020",
      phone: "0810000020",
      email: "admin-unverified@sut.ac.th",
      passwordHash: "hash",
      requireEmailVerification: true,
    });
    expect(result).toEqual({ ok: false, error: "duplicate" });
  });

  it("ซ้ำกับนักศึกษาที่ยังไม่ยืนยันแต่มีคำสั่งซื้ออยู่ในระบบ → duplicate", async () => {
    const [existing] = await db
      .insert(users)
      .values({
        fullName: "มีออเดอร์แล้ว",
        studentId: "B6800030",
        phone: "0810000030",
        email: "hasorder30@g.sut.ac.th",
        emailVerifiedAt: null,
      })
      .returning({ id: users.id });

    await db.insert(orders).values({
      orderNumber: "ENG-REG-0030",
      userId: existing.id,
      size: "M",
      quantity: 1,
      unitPrice: 300,
      totalAmount: 300,
    });

    const result = await registerStudentAccount(db, {
      fullName: "สมัครทับ",
      studentId: "B6800030",
      phone: "0810000039",
      email: "hasorder30@g.sut.ac.th",
      passwordHash: "hash",
      requireEmailVerification: true,
    });
    expect(result).toEqual({ ok: false, error: "duplicate" });
  });

  it("สมัครซ้ำด้วยอีเมลเดิมบนบัญชีที่ยังไม่ยืนยัน → อัปเดตแถวเดิม ลบ session เก่า แต่คง email_otps (กันบายพาส rate-limit)", async () => {
    const t0 = new Date("2026-12-08T11:00:00Z");
    const first = await registerStudentAccount(db, {
      fullName: "ชื่อเก่า",
      studentId: "B6800040",
      phone: "0810000040",
      email: "same40@g.sut.ac.th",
      passwordHash: "old-hash",
      requireEmailVerification: true,
      now: t0,
    });
    expect(first.ok).toBe(true);
    if (!first.ok) return;

    // สร้าง session เก่าและออก OTP รอบแรก
    await db.insert(sessions).values({
      id: "sess-old-40",
      userId: first.userId,
      expiresAt: new Date(t0.getTime() + 3600_000),
    });
    expect(
      await issueEmailOtp(db, {
        userId: first.userId,
        email: "same40@g.sut.ac.th",
        fullName: "ชื่อเก่า",
        sendMail: noopSend,
        now: t0,
      }),
    ).toEqual({ ok: true });

    // สมัครใหม่ด้วยอีเมลเดิมภายใน 10 วินาที (เปลี่ยนชื่อ/เบอร์/รหัสผ่าน)
    const t1 = new Date(t0.getTime() + 10_000);
    const second = await registerStudentAccount(db, {
      fullName: "ชื่อใหม่",
      studentId: "B6800040",
      phone: "0819999940",
      email: "same40@g.sut.ac.th",
      passwordHash: "new-hash",
      requireEmailVerification: true,
      now: t1,
    });
    expect(second).toEqual({ ok: true, userId: first.userId });

    // ข้อมูลถูกอัปเดต in-place
    const [updated] = await db.select().from(users).where(eq(users.id, first.userId));
    expect(updated.fullName).toBe("ชื่อใหม่");
    expect(updated.phone).toBe("0819999940");
    expect(updated.passwordHash).toBe("new-hash");

    // session เก่าถูกลบ
    const remainingSessions = await db.select().from(sessions).where(eq(sessions.userId, first.userId));
    expect(remainingSessions).toHaveLength(0);

    // email_otps ยังอยู่ → ขอรหัสซ้ำภายใน 60 วินาทีต้องติด tooSoon
    const otpRows = await db.select().from(emailOtps).where(eq(emailOtps.userId, first.userId));
    expect(otpRows).toHaveLength(1);
    const spamAttempt = await issueEmailOtp(db, {
      userId: first.userId,
      email: "same40@g.sut.ac.th",
      fullName: "ชื่อใหม่",
      sendMail: noopSend,
      now: t1,
    });
    expect(spamAttempt).toMatchObject({ ok: false, error: "tooSoon", retryAfterSeconds: 50 });
  });

  it("สมัครใหม่ด้วย studentId เดิมแต่แก้ไขอีเมลใหม่ → ลบแถวเก่าที่ยังไม่ยืนยันและสร้างบัญชีใหม่", async () => {
    const t0 = new Date("2026-12-08T12:00:00Z");
    const typo = await registerStudentAccount(db, {
      fullName: "พิมพ์อีเมลผิด",
      studentId: "B6800050",
      phone: "0810000050",
      email: "typo50@g.sut.ac.th",
      passwordHash: "hash1",
      requireEmailVerification: true,
      now: t0,
    });
    expect(typo.ok).toBe(true);
    if (!typo.ok) return;

    await db.insert(sessions).values({
      id: "sess-typo-50",
      userId: typo.userId,
      expiresAt: new Date(t0.getTime() + 3600_000),
    });

    const fixed = await registerStudentAccount(db, {
      fullName: "อีเมลถูกต้อง",
      studentId: "B6800050",
      phone: "0810000050",
      email: "fixed50@g.sut.ac.th",
      passwordHash: "hash2",
      requireEmailVerification: true,
      now: new Date(t0.getTime() + 5_000),
    });
    expect(fixed.ok).toBe(true);
    if (!fixed.ok) return;
    expect(fixed.userId).not.toBe(typo.userId);

    // แถวเก่าหายไปพร้อม session
    expect(await db.select().from(users).where(eq(users.id, typo.userId))).toHaveLength(0);
    expect(await db.select().from(sessions).where(eq(sessions.userId, typo.userId))).toHaveLength(0);

    // แถวใหม่ใช้อีเมลใหม่เรียบร้อย
    const [newUser] = await db.select().from(users).where(eq(users.id, fixed.userId));
    expect(newUser.email).toBe("fixed50@g.sut.ac.th");
    expect(newUser.studentId).toBe("B6800050");
  });

  it("กรณีชน 2 แถวที่ยังไม่ยืนยันทั้งคู่ (Row A ถือ studentId, Row B ถือ email) → รวม/อัปเดตให้สำเร็จ", async () => {
    const [rowA] = await db
      .insert(users)
      .values({
        fullName: "Row A",
        studentId: "B6800060",
        email: "rowa60@g.sut.ac.th",
        emailVerifiedAt: null,
      })
      .returning({ id: users.id });
    const [rowB] = await db
      .insert(users)
      .values({
        fullName: "Row B",
        studentId: "B6800061",
        email: "rowb60@g.sut.ac.th",
        emailVerifiedAt: null,
      })
      .returning({ id: users.id });

    const res = await registerStudentAccount(db, {
      fullName: "Merged Student",
      studentId: "B6800060",
      phone: "0810000060",
      email: "rowb60@g.sut.ac.th",
      passwordHash: "merged-hash",
      requireEmailVerification: true,
    });
    expect(res).toEqual({ ok: true, userId: rowB.id });

    expect(await db.select().from(users).where(eq(users.id, rowA.id))).toHaveLength(0);
    const [kept] = await db.select().from(users).where(eq(users.id, rowB.id));
    expect(kept.studentId).toBe("B6800060");
    expect(kept.email).toBe("rowb60@g.sut.ac.th");
    expect(kept.fullName).toBe("Merged Student");
  });

  it("กรณีชน 2 แถวแบบผสม (1 แถวยังไม่ยืนยัน, 1 แถวยืนยันแล้ว) → duplicate และห้ามลบแถวใดเลย", async () => {
    const [unverifiedRow] = await db
      .insert(users)
      .values({
        fullName: "Unverified Mix",
        studentId: "B6800070",
        email: "unverified70@g.sut.ac.th",
        emailVerifiedAt: null,
      })
      .returning({ id: users.id });
    const [verifiedRow] = await db
      .insert(users)
      .values({
        fullName: "Verified Mix",
        studentId: "B6800071",
        email: "verified70@g.sut.ac.th",
        emailVerifiedAt: new Date("2026-12-08T08:00:00Z"),
      })
      .returning({ id: users.id });

    const res = await registerStudentAccount(db, {
      fullName: "Mixed Conflict",
      studentId: "B6800070",
      phone: "0810000070",
      email: "verified70@g.sut.ac.th",
      passwordHash: "hash",
      requireEmailVerification: true,
    });
    expect(res).toEqual({ ok: false, error: "duplicate" });

    // ทั้งสองแถวยังอยู่ครบ
    expect(await db.select().from(users).where(eq(users.id, unverifiedRow.id))).toHaveLength(1);
    expect(await db.select().from(users).where(eq(users.id, verifiedRow.id))).toHaveLength(1);
  });

  it("บุคคลภายนอก (studentId = null): สมัครพร้อมกันหลายคนได้ไม่ชน UNIQUE และซ้ำอีเมลที่ยืนยันแล้ว → duplicate", async () => {
    const now = new Date("2026-12-09T10:00:00Z");
    const ext1 = await registerStudentAccount(db, {
      fullName: "บุคคลภายนอก 1",
      studentId: null,
      phone: "0890000001",
      email: "external1@gmail.com",
      passwordHash: "hash-ext-1",
      requireEmailVerification: false,
      now,
    });
    const ext2 = await registerStudentAccount(db, {
      fullName: "บุคคลภายนอก 2",
      studentId: null,
      phone: "0890000002",
      email: "external2@gmail.com",
      passwordHash: "hash-ext-2",
      requireEmailVerification: true,
      now,
    });
    expect(ext1.ok).toBe(true);
    expect(ext2.ok).toBe(true);
    if (ext1.ok && ext2.ok) {
      const [u1] = await db.select().from(users).where(eq(users.id, ext1.userId));
      const [u2] = await db.select().from(users).where(eq(users.id, ext2.userId));
      expect(u1.studentId).toBeNull();
      expect(u2.studentId).toBeNull();
      expect(u1.emailVerifiedAt).toBeInstanceOf(Date);
      expect(u2.emailVerifiedAt).toBeNull();
    }

    // สมัครทับอีเมลบุคคลภายนอกที่ยืนยันแล้ว → duplicate
    const dup = await registerStudentAccount(db, {
      fullName: "สมัครทับ",
      studentId: null,
      phone: "0890000099",
      email: "external1@gmail.com",
      passwordHash: "hash-dup",
      requireEmailVerification: true,
      now,
    });
    expect(dup).toEqual({ ok: false, error: "duplicate" });
  });

  it("บุคคลภายนอกที่ยังไม่ยืนยัน OTP: สมัครซ้ำอีเมลเดิมอัปเดต in-place คง rate-limit และเปลี่ยนจากนักศึกษา → ภายนอกได้", async () => {
    const t0 = new Date("2026-12-09T11:00:00Z");
    const first = await registerStudentAccount(db, {
      fullName: "ตอนแรกใส่นักศึกษา",
      studentId: "B6800095",
      phone: "0890000095",
      email: "switch95@gmail.com",
      passwordHash: "hash-old",
      requireEmailVerification: true,
      now: t0,
    });
    expect(first.ok).toBe(true);
    if (!first.ok) return;

    await issueEmailOtp(db, {
      userId: first.userId,
      email: "switch95@gmail.com",
      fullName: "ตอนแรกใส่นักศึกษา",
      sendMail: noopSend,
      now: t0,
    });

    // เปลี่ยนใจสมัครใหม่ด้วยอีเมลเดิมเป็นบุคคลภายนอก (studentId = null)
    const t1 = new Date(t0.getTime() + 10_000);
    const switched = await registerStudentAccount(db, {
      fullName: "เปลี่ยนเป็นบุคคลภายนอก",
      studentId: null,
      phone: "0890000096",
      email: "switch95@gmail.com",
      passwordHash: "hash-new",
      requireEmailVerification: true,
      now: t1,
    });
    expect(switched).toEqual({ ok: true, userId: first.userId });

    const [u] = await db.select().from(users).where(eq(users.id, first.userId));
    expect(u.studentId).toBeNull();
    expect(u.fullName).toBe("เปลี่ยนเป็นบุคคลภายนอก");

    // ยังคง rate-limit OTP 60 วินาที
    const spam = await issueEmailOtp(db, {
      userId: first.userId,
      email: "switch95@gmail.com",
      fullName: "เปลี่ยนเป็นบุคคลภายนอก",
      sendMail: noopSend,
      now: t1,
    });
    expect(spam).toMatchObject({ ok: false, error: "tooSoon", retryAfterSeconds: 50 });

    // ยกเลิกบัญชีบุคคลภายนอกที่ยังไม่ยืนยันได้สะอาด
    expect(await deleteUnverifiedStudentAccount(db, first.userId)).toEqual({ deleted: true });
    expect(await db.select().from(users).where(eq(users.id, first.userId))).toHaveLength(0);
  });
});

describe("deleteUnverifiedStudentAccount", () => {
  it("ลบบัญชีนักศึกษาที่ยังไม่ยืนยันพร้อม cascade sessions และ email_otps", async () => {
    const t0 = new Date("2026-12-08T13:00:00Z");
    const [u] = await db
      .insert(users)
      .values({
        fullName: "ยกเลิกสมัคร",
        studentId: "B6800080",
        email: "cancel80@g.sut.ac.th",
        emailVerifiedAt: null,
      })
      .returning({ id: users.id });

    await db.insert(sessions).values({
      id: "sess-cancel-80",
      userId: u.id,
      expiresAt: new Date(t0.getTime() + 3600_000),
    });
    await issueEmailOtp(db, {
      userId: u.id,
      email: "cancel80@g.sut.ac.th",
      fullName: "ยกเลิกสมัคร",
      sendMail: noopSend,
      now: t0,
    });

    expect(await deleteUnverifiedStudentAccount(db, u.id)).toEqual({ deleted: true });
    expect(await db.select().from(users).where(eq(users.id, u.id))).toHaveLength(0);
    expect(await db.select().from(sessions).where(eq(sessions.userId, u.id))).toHaveLength(0);
    expect(await db.select().from(emailOtps).where(eq(emailOtps.userId, u.id))).toHaveLength(0);
  });

  it("ปฏิเสธการลบบัญชีที่ยืนยันแล้ว, แอดมิน, หรือนักศึกษาที่มีคำสั่งซื้อ", async () => {
    const [verifiedUser] = await db
      .insert(users)
      .values({
        fullName: "ยืนยันแล้ว 81",
        studentId: "B6800081",
        email: "verified81@g.sut.ac.th",
        emailVerifiedAt: new Date(),
      })
      .returning({ id: users.id });

    const [adminUser] = await db
      .insert(users)
      .values({
        fullName: "แอดมิน 82",
        email: "admin82@sut.ac.th",
        role: "admin",
        adminScope: "pickup",
        emailVerifiedAt: null,
      })
      .returning({ id: users.id });

    const [studentWithOrder] = await db
      .insert(users)
      .values({
        fullName: "มีออเดอร์ 83",
        studentId: "B6800083",
        email: "order83@g.sut.ac.th",
        emailVerifiedAt: null,
      })
      .returning({ id: users.id });
    await db.insert(orders).values({
      orderNumber: "ENG-REG-0083",
      userId: studentWithOrder.id,
      size: "L",
      quantity: 1,
      unitPrice: 300,
      totalAmount: 300,
    });

    expect(await deleteUnverifiedStudentAccount(db, verifiedUser.id)).toEqual({ deleted: false });
    expect(await deleteUnverifiedStudentAccount(db, adminUser.id)).toEqual({ deleted: false });
    expect(await deleteUnverifiedStudentAccount(db, studentWithOrder.id)).toEqual({ deleted: false });

    // ยืนยันว่าไม่มีบัญชีใดถูกลบ
    expect(await db.select().from(users).where(eq(users.id, verifiedUser.id))).toHaveLength(1);
    expect(await db.select().from(users).where(eq(users.id, adminUser.id))).toHaveLength(1);
    expect(await db.select().from(users).where(eq(users.id, studentWithOrder.id))).toHaveLength(1);
  });
});
