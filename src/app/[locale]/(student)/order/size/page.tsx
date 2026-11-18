// เลือกไซซ์ — อ่านช่วงเปิดรับจองบนเซิร์ฟเวอร์ เพื่อปิดปุ่มสั่งจองเมื่อยังไม่เปิดหรือปิดรับแล้ว
import { getDb } from "@/server/db";
import { getOrderWindow } from "@/server/services/order-window";
import SizeView from "./SizeView";

export const dynamic = "force-dynamic";

export default async function SelectSizePage() {
  const orderWindow = await getOrderWindow(await getDb());
  return <SizeView orderWindow={orderWindow} />;
}
