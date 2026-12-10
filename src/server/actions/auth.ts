// Server Actions ของระบบสมาชิก: สมัครสมาชิก / เข้าสู่ระบบ / ออกจากระบบ
"use server";

import { eq, or } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { getLocale } from "next-intl/server";
import { redirect } from "@/i18n/navigation";
import { getDb, schema } from "@/server/db";
import { hashPassword, verifyPassword } from "@/server/auth/password";
import {
  createSession,
  destroyOtherSessions,
  destroySession,
  getCurrentUser,
  needsEmailVerification,
  requireUser,
} from "@/server/auth/session";
import { isEmailEnabled, sendMail } from "@/server/services/mailer";
import { getEmailOtpStatus, issueEmailOtp, verifyEmailOtp } from "@/server/services/email-otp";
import { deleteUnverifiedStudentAccount, registerStudentAccount } from "@/server/services/registration";
import { clearFailedLogins, isLoginLocked, recordFailedLogin } from "@/server/services/login-throttle";
import { cleanCode } from "@/lib/clean-input";
import { getDefaultAdminHome } from "@/lib/permissions";

/**
 * ผลลัพธ์ที่ส่งกลับไปให้ฟอร์มแสดง
 * error = รหัสข้อผิดพลาด (ข้อความแต่ละภาษาอยู่ใน messages ที่ AuthErrors.<รหัส>)
 * values = ค่าที่กรอกไว้ (ยกเว้นรหัสผ่าน) เพื่อเติมกลับลงฟอร์ม ผู้ใช้จะได้ไม่ต้องพิมพ์ใหม่
 */
export type AuthFormState = {
  /** true = ทำสำเร็จ (ใช้กับฟอร์มที่ไม่พาไปหน้าอื่น เช่น เปลี่ยนรหัสผ่าน) */
  ok?: boolean;
  error?: string;
  values?: Record<string, string>;
};

const text = (formData: FormData, key: string) => String(formData.get(key) ?? "").trim();
/** ช่องที่เป็นรหัส/อีเมล/เบอร์โทร: ล้างอักขระมองไม่เห็นและตัว full-width ที่ติดมาจากการวาง */
const code = (formData: FormData, key: string) => cleanCode(String(formData.get(key) ?? ""));

// ---------- สมัครสมาชิก ----------
export async function register(_prev: AuthFormState, formData: FormData): Promise<AuthFormState> {
  const applicantType = formData.get("applicantType") === "external" ? "external" : "student";
  const fullName = text(formData, "fullName");
  const rawStudentId = code(formData, "studentId").toUpperCase();
  const studentId = applicantType === "external" ? null : rawStudentId;
  const phone = code(formData, "phone");
  const email = code(formData, "email").toLowerCase();
  const password = String(formData.get("password") ?? "");
  const confirmPassword = String(formData.get("confirmPassword") ?? "");
  const values = { applicantType, fullName, studentId: rawStudentId, phone, email };

  // ตรวจข้อมูลบนเซิร์ฟเวอร์เสมอ (ข้ามการตรวจในหน้าเว็บได้ง่าย)
  if (!fullName || fullName.length > 100) return { error: "fullName", values };
  if (applicantType === "student" && (!studentId || !/^[A-Z]\d{7}$/.test(studentId))) {
    return { error: "studentId", values };
  }
  if (!/^0\d{8,9}$/.test(phone.replace(/[-\s]/g, ""))) return { error: "phone", values };
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 200) return { error: "email", values };
  if (password.length < 8 || password.length > 200) return { error: "passwordLength", values };
  if (password !== confirmPassword) return { error: "passwordMismatch", values };
  if (formData.get("consent") !== "on") return { error: "consent", values };

  const db = await getDb();
  const passwordHash = await hashPassword(password);
  const emailEnabled = isEmailEnabled();

  const registered = await registerStudentAccount(db, {
    fullName,
    studentId,
    phone: phone.replace(/[-\s]/g, ""),
    email,
    passwordHash,
    requireEmailVerification: emailEnabled,
  });
  if (!registered.ok) return { error: "duplicate", values };

  await createSession(registered.userId, true);
  // ให้ทุกหน้า (รวมถึง Header) โหลดข้อมูลผู้ใช้ใหม่
  revalidatePath("/", "layout");

  if (emailEnabled) {
    // ส่งรหัสทันทีหลังสมัคร (ถ้าเพิ่งส่งไปไม่ถึง 60 วินาทีบนอีเมลเดิม ก็พาไปหน้ากรอกรหัสพร้อม cooldown จริง)
    await issueEmailOtp(db, { userId: registered.userId, email, fullName, sendMail });
    redirect({ href: "/verify-email", locale: await getLocale() });
  }
  redirect({ href: "/", locale: await getLocale() });
  return {};
}

// ---------- เข้าสู่ระบบ ----------
export async function login(_prev: AuthFormState, formData: FormData): Promise<AuthFormState> {
  const identifier = code(formData, "identifier");
  const password = String(formData.get("password") ?? "");
  const remember = formData.get("remember") === "on";
  const values = { identifier };

  if (!identifier || !password) return { error: "required", values };

  const db = await getDb();
  // ผิดเกินกำหนดในช่วงเวลาที่ผ่านมา → ไม่ตรวจรหัสผ่านเลย (แม้รหัสถูกก็ต้องรอ กันการเดาต่อ)
  if (await isLoginLocked(db, identifier)) return { error: "tooManyAttempts", values };

  // กรอกได้ทั้งอีเมลหรือรหัสนักศึกษา
  const [user] = await db
    .select({
      id: schema.users.id,
      fullName: schema.users.fullName,
      email: schema.users.email,
      role: schema.users.role,
      adminScope: schema.users.adminScope,
      isSuperAdmin: schema.users.isSuperAdmin,
      passwordHash: schema.users.passwordHash,
      emailVerifiedAt: schema.users.emailVerifiedAt,
    })
    .from(schema.users)
    .where(
      or(eq(schema.users.email, identifier.toLowerCase()), eq(schema.users.studentId, identifier.toUpperCase()))
    )
    .limit(1);

  // บอกแค่ว่า "ไม่ถูกต้อง" ไม่บอกว่าผิดที่บัญชีหรือรหัสผ่าน (กันคนเดาว่ามีบัญชีนี้ไหม)
  if (!user?.passwordHash || !(await verifyPassword(password, user.passwordHash))) {
    await recordFailedLogin(db, identifier);
    return { error: "invalidCredentials", values };
  }

  await clearFailedLogins(db, identifier);
  await createSession(user.id, remember);
  revalidatePath("/", "layout");
  // สมัครไว้แต่ยังไม่ได้ยืนยันอีเมล → ถ้า OTP เดิมหมดอายุ/ไม่มีอยู่ ส่งรหัสใหม่ให้ทันทีแล้วไปหน้ากรอกรหัส OTP
  if (needsEmailVerification({ role: user.role, emailVerified: user.emailVerifiedAt !== null })) {
    const otpStatus = await getEmailOtpStatus(db, user.id);
    if (!otpStatus.hasActiveOtp && otpStatus.cooldownSeconds === 0) {
      await issueEmailOtp(db, {
        userId: user.id,
        email: user.email,
        fullName: user.fullName,
        sendMail,
      });
    }
    redirect({ href: "/verify-email", locale: await getLocale() });
  }
  redirect({ href: getDefaultAdminHome(user), locale: await getLocale() });
  return {};
}

// ---------- ยืนยันอีเมลด้วย OTP ----------
/** กรอกรหัส 6 หลักที่ได้ทางอีเมล — ถูกต้อง → ไปหน้าแรก */
export async function verifyEmail(_prev: AuthFormState, formData: FormData): Promise<AuthFormState> {
  const user = await requireUser({ allowUnverified: true });
  const db = await getDb();
  const result = await verifyEmailOtp(db, { userId: user.id, code: String(formData.get("code") ?? "") });
  if (!result.ok) return { error: `otp_${result.error}` };
  revalidatePath("/", "layout");
  redirect({ href: "/", locale: await getLocale() });
  return {};
}

/** ขอรหัสใหม่ (ส่งได้ทุก 60 วินาที ไม่เกิน 5 ครั้งต่อชั่วโมง) */
export async function resendEmailOtp(): Promise<{ ok: boolean; error?: string; retryAfterSeconds?: number }> {
  const user = await requireUser({ allowUnverified: true });
  const db = await getDb();
  const result = await issueEmailOtp(db, { userId: user.id, email: user.email, fullName: user.fullName, sendMail });
  return result.ok ? { ok: true } : { ok: false, error: `otp_${result.error}`, retryAfterSeconds: result.retryAfterSeconds };
}

// ---------- ยกเลิกการสมัครที่ยังไม่ยืนยันอีเมล ----------
/** ลบบัญชีนักศึกษาที่ยังไม่ยืนยัน OTP (กรณีพิมพ์อีเมลผิด) + ล้าง session แล้วพาไปหน้าสมัครสมาชิกใหม่ */
export async function cancelUnverifiedRegistration() {
  const user = await getCurrentUser();
  const locale = await getLocale();
  if (!user) {
    redirect({ href: "/register", locale });
  }
  if (!needsEmailVerification(user!)) {
    redirect({ href: "/", locale });
  }
  const db = await getDb();
  await deleteUnverifiedStudentAccount(db, user!.id);
  await destroySession();
  revalidatePath("/", "layout");
  redirect({ href: "/register", locale });
}

// ---------- ออกจากระบบ ----------
export async function logout() {
  await destroySession();
  revalidatePath("/", "layout");
  redirect({ href: "/login", locale: await getLocale() });
}

// ---------- เปลี่ยนรหัสผ่าน ----------
/**
 * ผู้ใช้ที่ล็อกอินอยู่เปลี่ยนรหัสผ่านของตัวเอง (นักศึกษาและแอดมิน)
 * สำเร็จ → ออกจากระบบเครื่องอื่นทั้งหมด (เครื่องนี้ยังใช้ต่อได้) และล้างสถานะ "ต้องเปลี่ยนรหัสผ่าน"
 * บัญชีที่ถูกบังคับเปลี่ยน (แอดมินใหม่) → พาไปหน้าแอดมินต่อ
 */
export async function changePassword(_prev: AuthFormState, formData: FormData): Promise<AuthFormState> {
  const user = await requireUser();
  const current = String(formData.get("currentPassword") ?? "");
  const next = String(formData.get("newPassword") ?? "");
  const confirm = String(formData.get("confirmPassword") ?? "");

  if (!current || !next) return { error: "required" };
  if (next.length < 8 || next.length > 200) return { error: "passwordLength" };
  if (next !== confirm) return { error: "passwordMismatch" };
  if (next === current) return { error: "samePassword" };

  const db = await getDb();
  const [row] = await db
    .select({ passwordHash: schema.users.passwordHash })
    .from(schema.users)
    .where(eq(schema.users.id, user.id))
    .limit(1);
  if (!row?.passwordHash || !(await verifyPassword(current, row.passwordHash))) {
    return { error: "wrongCurrentPassword" };
  }

  await db
    .update(schema.users)
    .set({ passwordHash: await hashPassword(next), mustChangePassword: false })
    .where(eq(schema.users.id, user.id));
  await destroyOtherSessions(user.id);

  revalidatePath("/", "layout");
  if (user.mustChangePassword) {
    redirect({ href: getDefaultAdminHome(user), locale: await getLocale() });
  }
  return { ok: true };
}
