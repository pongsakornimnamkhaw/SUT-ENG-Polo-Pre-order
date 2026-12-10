// หน้าจัดการสำหรับเจ้าหน้าที่ (ภาพรวม / การเงิน) — เฉพาะ Finance Admin และ Super Admin
import { getAllOrdersForAdmin } from "@/server/queries/orders";
import { requireFinanceAdmin } from "@/server/auth/session";
import { getUserPermissionRole } from "@/lib/permissions";
import AdminDashboard from "./AdminDashboard";

export default async function AdminPage() {
  const admin = await requireFinanceAdmin();
  const orders = await getAllOrdersForAdmin();
  return (
    <AdminDashboard
      initialOrders={orders}
      admin={{
        name: admin.fullName,
        email: admin.email,
        permissionRole: getUserPermissionRole(admin),
      }}
    />
  );
}
