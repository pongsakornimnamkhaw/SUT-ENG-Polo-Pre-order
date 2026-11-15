// Server Actions ของคำสั่งซื้อ (ฟังก์ชันที่หน้าเว็บเรียกได้ แต่ทำงานบนเซิร์ฟเวอร์)
// ส่วนการ "ดึงข้อมูล" มาแสดง อยู่ที่ src/server/queries/orders.ts
"use server";

import { sql } from "drizzle-orm";
import { getDb } from "@/server/db";
import { requireAdmin, requireUser } from "@/server/auth/session";
import { formatOrderNumber } from "@/lib/product";
import { calculateTotal, isValidQuantity, isValidSize } from "@/lib/pricing";
import { createPromptPayQrDataUrl, isValidPromptPayId } from "@/server/services/promptpay";
import { changeOrderStatus } from "@/server/services/order-status";

/** ขอเลขคำสั่งซื้อใหม่ เช่น "ENG-000001" (เรียกตอนกด "ถัดไป: ชำระเงิน" ในหน้าเลือกไซซ์) */
export async function reserveOrderNumber(): Promise<string> {
  await requireUser();
  const db = await getDb();
  // nextval = ขอเลขถัดไปจากตัวนับ ฐานข้อมูลรับประกันว่าไม่ซ้ำ แม้หลายคนกดพร้อมกัน
  const result = await db.execute(sql`select nextval('order_number_seq') as n`);
  const n = (result.rows[0] as { n: string | number }).n;
  return formatOrderNumber(n);
}

/**
 * แอดมินเปลี่ยนสถานะคำสั่งซื้อ: อนุมัติ = "verified", ปฏิเสธ = "rejected"
 * ทุกครั้งที่สถานะเปลี่ยนจริง จะบันทึกลงตาราง admin_logs ว่าแอดมินคนไหนเปลี่ยน
 */
export async function setOrderStatus(
  orderId: string,
  status: "verified" | "rejected"
): Promise<{ ok: boolean }> {
  // อยู่นอก try เพราะ requireAdmin() redirect ด้วยการ throw — ถ้าจับไว้ redirect จะไม่ทำงาน
  const admin = await requireAdmin();
  if (status !== "verified" && status !== "rejected") return { ok: false };

  try {
    const db = await getDb();
    return await changeOrderStatus(db, { adminId: admin.id, adminName: admin.fullName, orderId, status });
  } catch (error) {
    console.error("setOrderStatus failed", error);
    return { ok: false };
  }
}

export type PaymentQrResult =
  | { ok: true; amount: number; qrDataUrl: string }
  | { ok: false; error: "invalidOrder" | "notConfigured" };

/**
 * สร้าง QR พร้อมเพย์ที่ใส่ยอดตามจำนวนเสื้อ
 * ยอดคำนวณใหม่ที่เซิร์ฟเวอร์เสมอ ไม่รับยอดเงินจากเบราว์เซอร์
 * (เมื่อมี getMyOrders แล้ว: เปลี่ยนให้รับ orderId แล้วดึง size/quantity จากฐานข้อมูลแทน)
 */
export async function getPaymentQr(input: { size: string; quantity: number }): Promise<PaymentQrResult> {
  if (!isValidSize(input.size) || !isValidQuantity(input.quantity)) {
    return { ok: false, error: "invalidOrder" };
  }

  const promptPayId = process.env.PROMPTPAY_ID ?? "";
  if (!isValidPromptPayId(promptPayId)) {
    return { ok: false, error: "notConfigured" };
  }

  const amount = calculateTotal(input.quantity);
  const qrDataUrl = await createPromptPayQrDataUrl(promptPayId, amount);
  return { ok: true, amount, qrDataUrl };
}
