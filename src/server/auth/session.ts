// ระบบจำการล็อกอิน (session)
// ล็อกอินสำเร็จ → สุ่ม token ใส่ cookie ของเบราว์เซอร์ และเก็บค่า hash ของ token ไว้ในตาราง sessions
// ทุกครั้งที่เปิดหน้า → อ่าน cookie แล้วหาในตาราง sessions ว่าเป็นของผู้ใช้คนไหน
import "server-only";
import { createHash, randomBytes } from "node:crypto";
import { cache } from "react";
import { cookies } from "next/headers";
import { and, eq, gt, lt, ne } from "drizzle-orm";
import { getLocale } from "next-intl/server";
import { redirect } from "@/i18n/navigation";
import { getDb, schema } from "@/server/db";
import { isEmailEnabled } from "@/server/services/mailer";
import {
  canAccessAdminOverview,
  canAccessAdminPickup,
  canAccessSuperAdmin,
  getDefaultAdminHome,
  type AdminScope,
} from "@/lib/permissions";

const COOKIE_NAME = "polo_session";
const DAY_MS = 24 * 60 * 60 * 1000;

/** ข้อมูลผู้ใช้ที่ล็อกอินอยู่ (ไม่มีรหัสผ่าน) */
export type CurrentUser = {
  id: string;
  fullName: string;
  email: string;
  studentId: string | null;
  phone?: string | null;
  role: "student" | "admin";
  /** ขอบเขตสิทธิ์ของแอดมินทั่วไป: finance หรือ pickup (null สำหรับ student และ super admin) */
  adminScope: AdminScope | null;
  /** true = super admin (จัดการแอดมิน ดูประวัติ แก้ไขคำสั่งซื้อ) — มีความหมายเฉพาะเมื่อ role = "admin" */
  isSuperAdmin: boolean;
  /** true = ต้องเปลี่ยนรหัสผ่านก่อนเข้าหน้าแอดมิน (บัญชีที่ super admin สร้างพร้อมรหัสเริ่มต้น) */
  mustChangePassword: boolean;
  /** ยืนยันอีเมลด้วย OTP แล้วหรือยัง */
  emailVerified: boolean;
};

function hashToken(token: string) {
  return createHash("sha256").update(token).digest("hex");
}

/** cookie ต้องส่งผ่าน HTTPS เท่านั้นตอนใช้งานจริง (ปิดได้ด้วย SESSION_COOKIE_SECURE=false ถ้ายังไม่มี HTTPS) */
function isSecureCookie() {
  const setting = process.env.SESSION_COOKIE_SECURE;
  if (setting) return setting === "true";
  return process.env.NODE_ENV === "production";
}

/** สร้าง session ใหม่หลังล็อกอิน/สมัครสมาชิกสำเร็จ */
export async function createSession(userId: string, remember: boolean) {
  const token = randomBytes(32).toString("base64url");
  // จดจำฉันไว้ = 30 วัน, ไม่จดจำ = 1 วัน (และ cookie หายเมื่อปิดเบราว์เซอร์)
  const lifetime = remember ? 30 * DAY_MS : DAY_MS;
  const expiresAt = new Date(Date.now() + lifetime);

  const db = await getDb();
  // เก็บกวาด session ที่หมดอายุแล้วของทุกคน (ตารางจะไม่โตเรื่อย ๆ) — ทำตอนล็อกอินซึ่งเกิดไม่บ่อย
  await db.delete(schema.sessions).where(lt(schema.sessions.expiresAt, new Date()));
  await db.insert(schema.sessions).values({ id: hashToken(token), userId, expiresAt });

  const cookieStore = await cookies();
  cookieStore.set(COOKIE_NAME, token, {
    httpOnly: true, // JavaScript ในหน้าเว็บอ่าน cookie นี้ไม่ได้
    secure: isSecureCookie(),
    sameSite: "lax",
    path: "/",
    ...(remember ? { expires: expiresAt } : {}),
  });
}

/** ออกจากระบบ: ลบ session ในฐานข้อมูลและลบ cookie */
export async function destroySession() {
  const cookieStore = await cookies();
  const token = cookieStore.get(COOKIE_NAME)?.value;
  if (token) {
    const db = await getDb();
    await db.delete(schema.sessions).where(eq(schema.sessions.id, hashToken(token)));
  }
  cookieStore.delete(COOKIE_NAME);
}

/** ออกจากระบบทุกเครื่องของผู้ใช้คนนี้ ยกเว้นเครื่องที่ใช้อยู่ (ใช้หลังเปลี่ยนรหัสผ่าน) */
export async function destroyOtherSessions(userId: string) {
  const cookieStore = await cookies();
  const token = cookieStore.get(COOKIE_NAME)?.value;
  const db = await getDb();
  await db
    .delete(schema.sessions)
    .where(
      token
        ? and(eq(schema.sessions.userId, userId), ne(schema.sessions.id, hashToken(token)))
        : eq(schema.sessions.userId, userId)
    );
}

/**
 * ผู้ใช้ที่ล็อกอินอยู่ หรือ null ถ้ายังไม่ล็อกอิน
 * cache() = ใน 1 การเปิดหน้า เรียกกี่ครั้งก็ถามฐานข้อมูลแค่ครั้งเดียว
 */
export const getCurrentUser = cache(async (): Promise<CurrentUser | null> => {
  const cookieStore = await cookies();
  const token = cookieStore.get(COOKIE_NAME)?.value;
  if (!token) return null;

  const db = await getDb();
  const [row] = await db
    .select({
      id: schema.users.id,
      fullName: schema.users.fullName,
      email: schema.users.email,
      studentId: schema.users.studentId,
      phone: schema.users.phone,
      role: schema.users.role,
      adminScope: schema.users.adminScope,
      isSuperAdmin: schema.users.isSuperAdmin,
      mustChangePassword: schema.users.mustChangePassword,
      emailVerifiedAt: schema.users.emailVerifiedAt,
    })
    .from(schema.sessions)
    .innerJoin(schema.users, eq(schema.users.id, schema.sessions.userId))
    .where(and(eq(schema.sessions.id, hashToken(token)), gt(schema.sessions.expiresAt, new Date())))
    .limit(1);

  if (!row) return null;
  const { emailVerifiedAt, ...user } = row;
  return { ...user, emailVerified: emailVerifiedAt !== null };
});

/**
 * true = ผู้ใช้คนนี้ต้องยืนยันอีเมลก่อนใช้งาน
 * (เฉพาะนักศึกษา และเฉพาะตอนเปิดระบบส่งอีเมล — แอดมินถูกสร้างโดยทีม จึงไม่ต้องยืนยัน)
 */
export function needsEmailVerification(user: Pick<CurrentUser, "role" | "emailVerified">): boolean {
  return user.role === "student" && !user.emailVerified && isEmailEnabled();
}

/** ใช้ในหน้าที่ต้องล็อกอินก่อน: ถ้ายังไม่ล็อกอินจะพาไปหน้า Login */
export async function requireUser(options: { allowUnverified?: boolean } = {}): Promise<CurrentUser> {
  const user = await getCurrentUser();
  if (!user) {
    redirect({ href: "/login", locale: await getLocale() });
  }
  // สมัครแล้วแต่ยังไม่ยืนยันอีเมล → ไปหน้ากรอกรหัส OTP ก่อน (ยกเว้นหน้าที่ใช้ยืนยันเอง)
  if (!options.allowUnverified && needsEmailVerification(user!)) {
    redirect({ href: "/verify-email", locale: await getLocale() });
  }
  return user!;
}

/** ใช้ในหน้าของเจ้าหน้าที่: ต้องล็อกอินและเป็นแอดมิน ไม่งั้นพากลับหน้าแรก */
export async function requireAdmin(): Promise<CurrentUser> {
  const user = await requireUser();
  if (user.role !== "admin") {
    redirect({ href: "/", locale: await getLocale() });
  }
  // แอดมินใหม่ที่ยังใช้รหัสเริ่มต้น → ต้องตั้งรหัสผ่านของตัวเองก่อน
  if (user.mustChangePassword) {
    redirect({ href: "/account/password", locale: await getLocale() });
  }
  return user;
}

/** ใช้ในหน้าภาพรวม /admin และอนุมัติ/ปฏิเสธสลิป: เฉพาะ Finance Admin และ Super Admin */
export async function requireFinanceAdmin(): Promise<CurrentUser> {
  const user = await requireAdmin();
  if (!canAccessAdminOverview(user)) {
    redirect({ href: getDefaultAdminHome(user), locale: await getLocale() });
  }
  return user;
}

/** ใช้ในหน้ารับเสื้อ /admin/pickup และบันทึกรับเสื้อ/จัดส่ง: เฉพาะ Pickup Admin และ Super Admin */
export async function requirePickupAdmin(): Promise<CurrentUser> {
  const user = await requireAdmin();
  if (!canAccessAdminPickup(user)) {
    redirect({ href: getDefaultAdminHome(user), locale: await getLocale() });
  }
  return user;
}

/** ใช้ในหน้า/ฟังก์ชันของ super admin: ต้องเป็นแอดมินที่มีสิทธิ์ super admin ไม่งั้นพากลับหน้าแอดมินของตัวเอง */
export async function requireSuperAdmin(): Promise<CurrentUser> {
  const user = await requireAdmin();
  if (!canAccessSuperAdmin(user)) {
    redirect({ href: getDefaultAdminHome(user), locale: await getLocale() });
  }
  return user;
}
