// จำกัดการเดารหัสผ่าน: ล็อกอินผิดเกิน MAX_FAILED_LOGINS ครั้งภายใน LOCKOUT_MINUTES นาที → ล็อกบัญชีนั้นชั่วคราว
// นับตาม "สิ่งที่กรอกในช่องบัญชี" (อีเมล/รหัสนักศึกษา) จึงล็อกได้ทั้งบัญชีที่มีจริงและไม่มีจริง (ไม่บอกใบ้ว่ามีบัญชีไหม)
import "server-only";
import { and, eq, gte, lt, sql } from "drizzle-orm";
import type { Database } from "@/server/db";
import { loginAttempts } from "@/server/db/schema";

export const MAX_FAILED_LOGINS = 5;
export const LOCKOUT_MINUTES = 15;

function windowStart(now: Date) {
  return new Date(now.getTime() - LOCKOUT_MINUTES * 60 * 1000);
}

/** ช่องบัญชีที่กรอก → ค่ากลางสำหรับนับ (ตัวพิมพ์เล็ก ไม่มีช่องว่าง) */
export function normalizeIdentifier(identifier: string) {
  return identifier.trim().toLowerCase();
}

/** true = ผิดครบจำนวนแล้ว ต้องรอก่อน */
export async function isLoginLocked(db: Database, identifier: string, now = new Date()): Promise<boolean> {
  const [row] = await db
    .select({ n: sql<number>`count(*)::int` })
    .from(loginAttempts)
    .where(and(eq(loginAttempts.identifier, normalizeIdentifier(identifier)), gte(loginAttempts.createdAt, windowStart(now))));
  return Number(row?.n ?? 0) >= MAX_FAILED_LOGINS;
}

/** บันทึกการล็อกอินผิด 1 ครั้ง (และลบแถวเก่าเกิน 1 วันทิ้ง ไม่ให้ตารางโตไม่รู้จบ) */
export async function recordFailedLogin(db: Database, identifier: string, now = new Date()): Promise<void> {
  await db.insert(loginAttempts).values({ identifier: normalizeIdentifier(identifier), createdAt: now });
  await db.delete(loginAttempts).where(lt(loginAttempts.createdAt, new Date(now.getTime() - 24 * 60 * 60 * 1000)));
}

/** ล็อกอินสำเร็จ → ล้างประวัติผิดของบัญชีนั้น */
export async function clearFailedLogins(db: Database, identifier: string): Promise<void> {
  await db.delete(loginAttempts).where(eq(loginAttempts.identifier, normalizeIdentifier(identifier)));
}
