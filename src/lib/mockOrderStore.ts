// คลังคำสั่งซื้อชั่วคราว (ยังไม่มีฐานข้อมูล)
// เก็บไว้ในหน่วยความจำของเบราว์เซอร์เท่านั้น: เปลี่ยนหน้าภายในเว็บแล้วข้อมูลยังอยู่
// แต่ถ้ากดรีเฟรชหรือปิดแท็บ ข้อมูลจะหายทั้งหมด (จะถูกแทนด้วยฐานข้อมูล PostgreSQL — ดู src/server/actions/)
import { useSyncExternalStore } from "react";

// เก็บเฉพาะข้อมูลดิบ ส่วนข้อความที่แสดง (สถานะ, วันที่, หน่วยเงิน) ให้หน้าเว็บแปลตามภาษาเอง
export interface OrderItem {
  id: string;
  orderNumber: string;
  statusCode: "pending" | "verified" | "rejected";
  size: string;
  quantity: number;
  /** ราคารวม (บาท) */
  price: number;
  /** เวลาที่สั่ง แบบ ISO เช่น 2026-11-12T14:35:00.000Z */
  orderedAt: string;
  imageSrc?: string;
  /** path ไม่มีภาษานำหน้า (Link ของ next-intl จะเติม /th หรือ /en ให้) */
  actionHref?: string;
}

const EMPTY: OrderItem[] = [];

// ตัวแปรระดับไฟล์: อยู่ได้ตลอดที่แท็บยังเปิด และรีเซ็ตใหม่เมื่อรีเฟรช
let orders: OrderItem[] = EMPTY;
const listeners = new Set<() => void>();

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

function getSnapshot() {
  return orders;
}

function getServerSnapshot() {
  return EMPTY;
}

/** เลขคำสั่งซื้อถัดไป เช่น ENG-000001, ENG-000002 */
export function getNextOrderNumber() {
  return `ENG-${String(orders.length + 1).padStart(6, "0")}`;
}

/** เพิ่มคำสั่งซื้อใหม่ไว้บนสุดของรายการ (ถ้าเลขซ้ำจะไม่เพิ่มซ้ำ) */
export function addOrder(input: { orderNumber: string; size: string; quantity: number; unitPrice: number }) {
  if (orders.some((o) => o.orderNumber === input.orderNumber)) return;

  const newOrder: OrderItem = {
    id: input.orderNumber,
    orderNumber: input.orderNumber,
    statusCode: "pending",
    size: input.size,
    quantity: input.quantity,
    price: input.unitPrice * input.quantity,
    orderedAt: new Date().toISOString(),
    actionHref: `/orders/${input.orderNumber}/payment?size=${input.size}&qty=${input.quantity}`,
  };

  // สร้าง array ใหม่ทุกครั้ง เพื่อให้ React รู้ว่าข้อมูลเปลี่ยนแล้ววาดหน้าใหม่
  orders = [newOrder, ...orders];
  listeners.forEach((listener) => listener());
}

/** Hook สำหรับอ่านรายการคำสั่งซื้อ หน้าจะอัปเดตเองเมื่อมีคำสั่งซื้อใหม่ */
export function useOrders() {
  return useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
}
