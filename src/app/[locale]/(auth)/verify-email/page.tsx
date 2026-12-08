// ยืนยันอีเมลด้วยรหัส OTP หลังสมัครสมาชิก (อยู่ในกลุ่ม (auth) จึงได้หน้าตาแบบเดียวกับหน้าเข้าสู่ระบบ)
import { getLocale } from "next-intl/server";
import { redirect } from "@/i18n/navigation";
import { getDb } from "@/server/db";
import { getCurrentUser, needsEmailVerification } from "@/server/auth/session";
import { getEmailOtpStatus } from "@/server/services/email-otp";
import VerifyEmailForm from "./VerifyEmailForm";

export default async function VerifyEmailPage() {
  const locale = await getLocale();
  const user = await getCurrentUser();
  if (!user) {
    redirect({ href: "/login?reason=verify", locale });
  }
  // ยืนยันแล้ว หรือระบบอีเมลปิดอยู่ → ไม่ต้องอยู่หน้านี้
  if (!needsEmailVerification(user!)) {
    redirect({ href: "/", locale });
  }
  const otpStatus = await getEmailOtpStatus(await getDb(), user!.id);
  return (
    <VerifyEmailForm
      email={user!.email}
      initialCooldown={otpStatus.cooldownSeconds}
      hasActiveOtp={otpStatus.hasActiveOtp}
    />
  );
}
