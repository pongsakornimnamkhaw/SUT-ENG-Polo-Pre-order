// หน้าแรก — อ่านช่วงเปิดรับจองจากฐานข้อมูลบนเซิร์ฟเวอร์ แล้วส่งให้ HomeView แสดงป้ายสถานะ
import { getDb } from "@/server/db";
import { getOrderWindow } from "@/server/services/order-window";
import HomeView from "./HomeView";

// สถานะเปิด/ปิดรับจองเปลี่ยนตามเวลา ต้องคำนวณใหม่ทุกครั้งที่เปิดหน้า
export const dynamic = "force-dynamic";

export default async function HomePage() {
  const orderWindow = await getOrderWindow(await getDb());
  return <HomeView orderWindow={orderWindow} />;
}
