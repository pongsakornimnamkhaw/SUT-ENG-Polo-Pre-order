// คำสั่งซื้อของฉัน — ดึงคำสั่งซื้อของผู้ใช้ที่ล็อกอินอยู่จากฐานข้อมูล แล้วส่งให้ OrdersView แสดงผล
import { getMyOrders } from "@/server/queries/orders";
import OrdersView from "./OrdersView";

export default async function MyOrdersPage() {
  const orders = await getMyOrders();
  return <OrdersView orders={orders} />;
}
