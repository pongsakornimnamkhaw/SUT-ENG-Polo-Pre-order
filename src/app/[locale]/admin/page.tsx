// หน้าจัดการสำหรับเจ้าหน้าที่ — ดึงทุกคำสั่งซื้อจากฐานข้อมูล แล้วส่งให้ AdminDashboard แสดงผล
// (admin/layout.tsx ตรวจแล้วว่าเป็นแอดมิน)
import { getAllOrdersForAdmin } from "@/server/queries/orders";
import { requireAdmin } from "@/server/auth/session";
import AdminDashboard from "./AdminDashboard";

export default async function AdminPage() {
  const admin = await requireAdmin();
  const orders = await getAllOrdersForAdmin();
  return <AdminDashboard initialOrders={orders} admin={{ name: admin.fullName, email: admin.email, isSuperAdmin: admin.isSuperAdmin }} />;
}
