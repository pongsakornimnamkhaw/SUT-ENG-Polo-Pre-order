// หน้าจัดการการรับเสื้อและจัดส่งพัสดุ — เฉพาะ Pickup Admin และ Super Admin
import { getAllOrdersForAdmin } from "@/server/queries/orders";
import { requirePickupAdmin } from "@/server/auth/session";
import { getUserPermissionRole } from "@/lib/permissions";
import PickupDashboard from "./PickupDashboard";

export default async function AdminPickupPage() {
  const admin = await requirePickupAdmin();
  const orders = await getAllOrdersForAdmin();
  return (
    <PickupDashboard
      initialOrders={orders}
      admin={{
        name: admin.fullName,
        email: admin.email,
        permissionRole: getUserPermissionRole(admin),
      }}
    />
  );
}

