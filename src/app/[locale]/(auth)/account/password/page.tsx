// เปลี่ยนรหัสผ่าน (ใช้ได้ทั้งนักศึกษาและแอดมิน) — อยู่ในกลุ่ม (auth) จึงได้หน้าตาแบบเดียวกับหน้าเข้าสู่ระบบ
// แอดมินใหม่ที่ยังใช้รหัสเริ่มต้นจะถูกพามาที่นี่อัตโนมัติ (ดู requireAdmin)
import { requireUser } from "@/server/auth/session";
import { getDefaultAdminHome } from "@/lib/permissions";
import ChangePasswordForm from "./ChangePasswordForm";

export default async function ChangePasswordPage() {
  const user = await requireUser();
  return <ChangePasswordForm forced={user.mustChangePassword} backHref={getDefaultAdminHome(user)} />;
}
