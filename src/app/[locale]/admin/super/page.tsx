// หน้า Super Admin — จัดการบัญชีแอดมิน, ดูประวัติการทำงานของแอดมิน, แก้ไขคำสั่งซื้อ
// (admin/layout.tsx ตรวจแล้วว่าเป็นแอดมิน ที่นี่ตรวจเพิ่มว่าเป็น super admin)
import { requireSuperAdmin } from "@/server/auth/session";
import { getSuperAdminData } from "@/server/queries/super-admin";
import SuperAdminDashboard from "./SuperAdminDashboard";

export default async function SuperAdminPage() {
  const admin = await requireSuperAdmin(); // ไม่ใช่ super admin → พากลับหน้าแอดมิน
  const data = await getSuperAdminData();
  return (
    <SuperAdminDashboard
      data={data}
      admin={{ id: admin.id, name: admin.fullName, email: admin.email }}
    />
  );
}
