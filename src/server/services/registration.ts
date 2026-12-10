// บริการสมัครสมาชิกนักศึกษาและการยกเลิกบัญชีที่ยังไม่ยืนยัน OTP
// แยกเป็น pure-DB service เพื่อให้ทดสอบกับ PGlite ได้ตรง ๆ และรับประกันความปลอดภัยใน transaction
import "server-only";
import { eq, inArray, or } from "drizzle-orm";
import type { Database } from "@/server/db";
import { adminLogs, orders, sessions, users } from "@/server/db/schema";

export type RegisterStudentInput = {
  fullName: string;
  /** null = บุคคลภายนอก / บุคลากร / ศิษย์เก่าที่ไม่มีรหัสนักศึกษา */
  studentId: string | null;
  phone: string;
  email: string;
  passwordHash: string;
  /** true = เปิดระบบ OTP (ตั้ง emailVerifiedAt = null), false = ยืนยันอีเมลทันที */
  requireEmailVerification: boolean;
  now?: Date;
};

export type RegisterStudentResult =
  | { ok: true; userId: string }
  | { ok: false; error: "duplicate" };

function isPgUniqueViolation(error: unknown): boolean {
  if (!error || typeof error !== "object") return false;
  const err = error as { code?: string; cause?: { code?: string } };
  return err.code === "23505" || err.cause?.code === "23505";
}

/**
 * สร้างบัญชีนักศึกษาใหม่ หรือแทนที่/อัปเดตบัญชีที่ยังไม่ยืนยันอีเมล (เฉพาะเมื่อเปิดระบบ OTP)
 * กติกาความปลอดภัย:
 * - ห้ามแตะบัญชีที่ยืนยันอีเมลแล้ว (emailVerifiedAt !== null), บัญชีแอดมิน (role !== "student") หรือบัญชีที่มีคำสั่งซื้อ/ประวัติแอดมิน
 * - ถ้าซ้ำกับบัญชีที่ยังไม่ยืนยันและใช้ "อีเมลเดิม" → อัปเดตแถวเดิมแบบ in-place + ลบ session เก่า
 *   เพื่อคงประวัติใน email_otps ไว้บังคับ cooldown 60 วินาทีและเพดาน 5 ครั้ง/ชั่วโมง (กันสแปม OTP)
 * - ถ้าซ้ำกับบัญชีที่ยังไม่ยืนยันแต่ "เปลี่ยนอีเมลใหม่" (เช่น แก้อีเมลที่พิมพ์ผิด) → ลบแถวเก่าที่ยังไม่ยืนยันแล้วสร้างแถวใหม่
 */
export async function registerStudentAccount(
  db: Database,
  input: RegisterStudentInput,
): Promise<RegisterStudentResult> {
  const now = input.now ?? new Date();
  const emailVerifiedAt = input.requireEmailVerification ? null : now;

  try {
    return await db.transaction(async (tx) => {
      // บุคคลภายนอก (studentId = null) ตรวจชนเฉพาะอีเมลเท่านั้น ไม่ตรวจ student_id
      const conflictCondition = input.studentId
        ? or(eq(users.email, input.email), eq(users.studentId, input.studentId))
        : eq(users.email, input.email);

      const conflicts = await tx
        .select({
          id: users.id,
          email: users.email,
          studentId: users.studentId,
          role: users.role,
          emailVerifiedAt: users.emailVerifiedAt,
        })
        .from(users)
        .where(conflictCondition)
        .for("update");

      if (conflicts.length > 0) {
        // ปิดระบบ OTP อยู่ → บัญชีเดิมทั้งหมดถือว่าใช้งานอยู่แล้ว ห้ามทับ
        if (!input.requireEmailVerification) {
          return { ok: false, error: "duplicate" } as const;
        }

        // ถ้ามีแถวใดยืนยันแล้วหรือไม่ใช่ student → ห้ามแตะเด็ดขาด
        const allUnverifiedStudents = conflicts.every(
          (row) => row.role === "student" && row.emailVerifiedAt === null,
        );
        if (!allUnverifiedStudents) {
          return { ok: false, error: "duplicate" } as const;
        }

        const conflictIds = conflicts.map((row) => row.id);
        const [hasOrder, hasAdminLog] = await Promise.all([
          tx
            .select({ id: orders.id })
            .from(orders)
            .where(inArray(orders.userId, conflictIds))
            .limit(1),
          tx
            .select({ id: adminLogs.id })
            .from(adminLogs)
            .where(inArray(adminLogs.adminId, conflictIds))
            .limit(1),
        ]);
        if (hasOrder.length > 0 || hasAdminLog.length > 0) {
          return { ok: false, error: "duplicate" } as const;
        }

        // กรณีอีเมลตรงกับแถวที่ยังไม่ยืนยันเดิม → อัปเดตแถวเดิมแบบ in-place เพื่อคง rate-limit ใน email_otps
        const sameEmailRow = conflicts.find((row) => row.email === input.email);
        if (sameEmailRow) {
          const otherIds = conflictIds.filter((id) => id !== sameEmailRow.id);
          if (otherIds.length > 0) {
            await tx.delete(users).where(inArray(users.id, otherIds));
          }
          await tx
            .update(users)
            .set({
              fullName: input.fullName,
              studentId: input.studentId,
              phone: input.phone,
              passwordHash: input.passwordHash,
              emailVerifiedAt: null,
            })
            .where(eq(users.id, sameEmailRow.id));
          await tx.delete(sessions).where(eq(sessions.userId, sameEmailRow.id));
          return { ok: true, userId: sameEmailRow.id } as const;
        }

        // กรณี studentId ตรงแต่เปลี่ยนอีเมลใหม่ (เช่น พิมพ์อีเมลผิดตอนแรก) → ลบแถวเก่าที่ยังไม่ยืนยันทิ้ง
        await tx.delete(users).where(inArray(users.id, conflictIds));
      }

      const [created] = await tx
        .insert(users)
        .values({
          fullName: input.fullName,
          studentId: input.studentId,
          phone: input.phone,
          email: input.email,
          passwordHash: input.passwordHash,
          emailVerifiedAt,
        })
        .returning({ id: users.id });

      return { ok: true, userId: created.id } as const;
    });
  } catch (error) {
    if (isPgUniqueViolation(error)) {
      return { ok: false, error: "duplicate" };
    }
    throw error;
  }
}

export type DeleteUnverifiedResult = { deleted: boolean };

/**
 * ลบบัญชีนักศึกษาที่ยังไม่ยืนยันอีเมล (เรียกเมื่อผู้ใช้กด "ใช้อีเมลผิด? ยกเลิกบัญชีนี้และสมัครใหม่" บนหน้า OTP)
 * ลบ sessions และ email_otps ที่เกี่ยวข้องทั้งหมดผ่าน ON DELETE CASCADE
 */
export async function deleteUnverifiedStudentAccount(
  db: Database,
  userId: string,
): Promise<DeleteUnverifiedResult> {
  return db.transaction(async (tx) => {
    const [target] = await tx
      .select({
        id: users.id,
        role: users.role,
        emailVerifiedAt: users.emailVerifiedAt,
      })
      .from(users)
      .where(eq(users.id, userId))
      .limit(1)
      .for("update");

    if (!target || target.role !== "student" || target.emailVerifiedAt !== null) {
      return { deleted: false };
    }

    const [hasOrder, hasAdminLog] = await Promise.all([
      tx.select({ id: orders.id }).from(orders).where(eq(orders.userId, userId)).limit(1),
      tx.select({ id: adminLogs.id }).from(adminLogs).where(eq(adminLogs.adminId, userId)).limit(1),
    ]);
    if (hasOrder.length > 0 || hasAdminLog.length > 0) {
      return { deleted: false };
    }

    await tx.delete(users).where(eq(users.id, userId));
    return { deleted: true };
  });
}
