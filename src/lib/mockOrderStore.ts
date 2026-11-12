// คลังคำสั่งซื้อชั่วคราว (ยังไม่มีฐานข้อมูล)
// เก็บไว้ในหน่วยความจำของเบราว์เซอร์เท่านั้น: เปลี่ยนหน้าภายในเว็บแล้วข้อมูลยังอยู่
// แต่ถ้ากดรีเฟรชหรือปิดแท็บ ข้อมูลจะหายทั้งหมด (บท Supabase จะเปลี่ยนไปเก็บในฐานข้อมูลจริง)
import { useSyncExternalStore } from "react";
import { StatusType } from "@/components/Status";

export interface OrderItem {
  id: string;
  orderNumber: string;
  status: StatusType;
  statusCode: "pending" | "verified" | "rejected";
  itemName: string;
  size: string;
  quantity: number;
  price: number | string;
  currency: string;
  orderDate: string;
  imageSrc?: string;
  actionLabel?: string;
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

  const now = new Date();
  const date = now.toLocaleDateString("th-TH", { day: "2-digit", month: "short", year: "numeric" });
  const time = now.toLocaleTimeString("th-TH", { hour: "2-digit", minute: "2-digit" });

  const newOrder: OrderItem = {
    id: input.orderNumber,
    orderNumber: input.orderNumber,
    status: "Pending",
    statusCode: "pending",
    itemName: "เสื้อโปโลสำนักวิชาฯ",
    size: input.size,
    quantity: input.quantity,
    price: input.unitPrice * input.quantity,
    currency: "บาท",
    orderDate: `สั่งเมื่อ ${date} · ${time}`,
    actionLabel: "ดู",
    actionHref: `/th/orders/${input.orderNumber}/payment?size=${input.size}&qty=${input.quantity}`,
  };

  // สร้าง array ใหม่ทุกครั้ง เพื่อให้ React รู้ว่าข้อมูลเปลี่ยนแล้ววาดหน้าใหม่
  orders = [newOrder, ...orders];
  listeners.forEach((listener) => listener());
}

/** Hook สำหรับอ่านรายการคำสั่งซื้อ หน้าจะอัปเดตเองเมื่อมีคำสั่งซื้อใหม่ */
export function useOrders() {
  return useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
}
