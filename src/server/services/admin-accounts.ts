// จัดการบัญชีแอดมินโดย super admin: สร้างบัญชีแอดมินใหม่, เปลี่ยนขอบเขตสิทธิ์ และถอนสิทธิ์แอดมิน + บันทึกประวัติลง admin_logs
import "server-only";
import { eq } from "drizzle-orm";
import type { Database } from "@/server/db";
import { sessions, users } from "@/server/db/schema";
import { hashPassword } from "@/server/auth/password";
import { writeAdminLog } from "@/server/services/admin-log";
import { isValidAdminScope, type AdminScope } from "@/lib/permissions";

/** ผู้ที่ทำรายการ (super admin ที่ล็อกอินอยู่ จาก requireSuperAdmin()) */
export type Actor = { id: string; fullName: string };

export const ADMIN_NAME_MAX = 100;
export const ADMIN_PASSWORD_MIN = 8;
export const ADMIN_PASSWORD_MAX = 200;

export type CreateAdminInput = {
  actor: Actor;
  fullName: string;
  email: string;
  password: string;
  adminScope: AdminScope;
};

export type CreateAdminError =
  | "nameRequired"
  | "nameTooLong"
  | "invalidEmail"
  | "passwordLength"
  | "invalidScope"
  | "emailTaken";

export type CreateAdminResult = { ok: true; userId: string } | { ok: false; error: CreateAdminError };

/**
 * สร้างบัญชีแอดมินใหม่ (role = admin, adminScope = finance | pickup, ไม่ใช่ super admin) พร้อมรหัสผ่านเริ่มต้น
 * แอดมินใหม่ใช้อีเมลนี้และรหัสผ่านนี้ล็อกอินได้ทันที
 * - อีเมลซ้ำกับบัญชีที่มีอยู่ (รวมบัญชีนักศึกษา) → emailTaken
 */
export async function createAdminAccount(db: Database, input: CreateAdminInput): Promise<CreateAdminResult> {
  const fullName = input.fullName.trim();
  const email = input.email.trim().toLowerCase();

  if (!fullName) return { ok: false, error: "nameRequired" };
  if (fullName.length > ADMIN_NAME_MAX) return { ok: false, error: "nameTooLong" };
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 200) return { ok: false, error: "invalidEmail" };
  if (input.password.length < ADMIN_PASSWORD_MIN || input.password.length > ADMIN_PASSWORD_MAX) {
    return { ok: false, error: "passwordLength" };
  }
  if (!isValidAdminScope(input.adminScope)) return { ok: false, error: "invalidScope" };

  // เข้ารหัสก่อนเปิด transaction (ช้าโดยตั้งใจ ไม่ควรถือ lock ระหว่างรอ)
  const passwordHash = await hashPassword(input.password);

  return db.transaction(async (tx) => {
    const [existing] = await tx.select({ id: users.id }).from(users).where(eq(users.email, email)).limit(1);
    if (existing) return { ok: false, error: "emailTaken" } as const;

    const [created] = await tx
      .insert(users)
      // mustChangePassword: แอดมินใหม่ต้องตั้งรหัสผ่านของตัวเองตอนเข้าใช้ครั้งแรก (รหัสเริ่มต้นถูกส่งต่อกันมา)
      .values({
        fullName,
        email,
        passwordHash,
        role: "admin",
        adminScope: input.adminScope,
        isSuperAdmin: false,
        mustChangePassword: true,
        emailVerifiedAt: new Date(),
      })
      .returning({ id: users.id });

    await writeAdminLog(tx, {
      adminId: input.actor.id,
      adminName: input.actor.fullName,
      action: "admin_created",
      details: { targetName: fullName, targetEmail: email, adminScope: input.adminScope },
    });

    return { ok: true, userId: created.id } as const;
  });
}

export type UpdateAdminScopeInput = {
  actor: Actor;
  userId: string;
  adminScope: AdminScope;
};

export type UpdateAdminScopeResult =
  | { ok: true; changed: boolean }
  | { ok: false; error: "invalidScope" | "notFound" | "notAdmin" | "self" | "superAdmin" };

/**
 * เปลี่ยนขอบเขตสิทธิ์แอดมินทั่วไป (finance ↔ pickup) พร้อมบันทึกประวัติลง admin_logs
 * - เปลี่ยนสิทธิ์ตัวเองหรือ super admin ไม่ได้
 */
export async function updateAdminScope(
  db: Database,
  input: UpdateAdminScopeInput,
): Promise<UpdateAdminScopeResult> {
  if (!isValidAdminScope(input.adminScope)) return { ok: false, error: "invalidScope" };
  if (input.userId === input.actor.id) return { ok: false, error: "self" };

  return db.transaction(async (tx) => {
    const [target] = await tx
      .select({
        role: users.role,
        adminScope: users.adminScope,
        isSuperAdmin: users.isSuperAdmin,
        fullName: users.fullName,
        email: users.email,
      })
      .from(users)
      .where(eq(users.id, input.userId))
      .limit(1)
      .for("update");

    if (!target) return { ok: false, error: "notFound" } as const;
    if (target.role !== "admin") return { ok: false, error: "notAdmin" } as const;
    if (target.isSuperAdmin) return { ok: false, error: "superAdmin" } as const;

    const currentScope: AdminScope = target.adminScope === "pickup" ? "pickup" : "finance";
    if (currentScope === input.adminScope && target.adminScope === input.adminScope) {
      return { ok: true, changed: false } as const;
    }

    await tx
      .update(users)
      .set({ adminScope: input.adminScope })
      .where(eq(users.id, input.userId));

    await writeAdminLog(tx, {
      adminId: input.actor.id,
      adminName: input.actor.fullName,
      action: "admin_role_changed",
      details: {
        targetName: target.fullName,
        targetEmail: target.email,
        fromScope: currentScope,
        toScope: input.adminScope,
      },
    });

    return { ok: true, changed: true } as const;
  });
}

export type RemoveAdminInput = { actor: Actor; userId: string };

export type RemoveAdminResult =
  | { ok: true }
  | { ok: false; error: "notFound" | "notAdmin" | "self" | "superAdmin" };

/**
 * ถอนสิทธิ์แอดมิน: เปลี่ยน role กลับเป็น student, ล้าง adminScope และออกจากระบบทุกเครื่องของบัญชีนั้น
 * ไม่ลบบัญชี (ประวัติการทำงานเดิมของแอดมินคนนี้ยังอยู่ครบ)
 * - ถอนสิทธิ์ตัวเองไม่ได้ (กันล็อกตัวเองออกจากระบบ)
 * - ถอนสิทธิ์ super admin คนอื่นจากหน้าเว็บไม่ได้ (ต้องใช้สคริปต์ admin:make)
 */
export async function removeAdminAccess(db: Database, input: RemoveAdminInput): Promise<RemoveAdminResult> {
  if (input.userId === input.actor.id) return { ok: false, error: "self" };

  return db.transaction(async (tx) => {
    const [target] = await tx
      .select({ role: users.role, isSuperAdmin: users.isSuperAdmin, fullName: users.fullName, email: users.email })
      .from(users)
      .where(eq(users.id, input.userId))
      .limit(1)
      .for("update");

    if (!target) return { ok: false, error: "notFound" } as const;
    if (target.role !== "admin") return { ok: false, error: "notAdmin" } as const;
    if (target.isSuperAdmin) return { ok: false, error: "superAdmin" } as const;

    await tx
      .update(users)
      .set({ role: "student", isSuperAdmin: false, adminScope: null })
      .where(eq(users.id, input.userId));
    // ออกจากระบบทุกเครื่อง: หน้าแอดมินที่เปิดค้างไว้จะใช้ต่อไม่ได้ทันที
    await tx.delete(sessions).where(eq(sessions.userId, input.userId));

    await writeAdminLog(tx, {
      adminId: input.actor.id,
      adminName: input.actor.fullName,
      action: "admin_removed",
      details: { targetName: target.fullName, targetEmail: target.email },
    });

    return { ok: true } as const;
  });
}
