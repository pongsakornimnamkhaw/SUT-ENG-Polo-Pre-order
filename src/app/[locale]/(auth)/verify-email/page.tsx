// ยืนยันอีเมลด้วยรหัส OTP หลังสมัครสมาชิก (อยู่ในกลุ่ม (auth) จึงได้หน้าตาแบบเดียวกับหน้าเข้าสู่ระบบ)
import { getLocale } from "next-intl/server";
import { redirect } from "@/i18n/navigation";
import { needsEmailVerification, requireUser } from "@/server/auth/session";
import VerifyEmailForm from "./VerifyEmailForm";

export default async function VerifyEmailPage() {
  const user = await requireUser({ allowUnverified: true });
  // ยืนยันแล้ว หรือระบบอีเมลปิดอยู่ → ไม่ต้องอยู่หน้านี้
  if (!needsEmailVerification(user)) {
    redirect({ href: "/", locale: await getLocale() });
  }
  return <VerifyEmailForm email={user.email} />;
}
