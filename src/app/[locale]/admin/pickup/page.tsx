// หน้าจัดการการรับเสื้อและส่งมอบสำหรับเจ้าหน้าที่ — ดึงคำสั่งซื้อจากฐานข้อมูลแล้วส่งให้ PickupDashboard
import { getAllOrdersForAdmin } from "@/server/queries/orders";
import { requireAdmin } from "@/server/auth/session";
import PickupDashboard from "./PickupDashboard";

export default async function AdminPickupPage() {
  const admin = await requireAdmin();
  const orders = await getAllOrdersForAdmin();
  return (
    <PickupDashboard
      initialOrders={orders}
      admin={{ name: admin.fullName, email: admin.email, isSuperAdmin: admin.isSuperAdmin }}
    />
  );
}

