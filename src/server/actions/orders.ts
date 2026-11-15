// Server Actions ของคำสั่งซื้อ (ฟังก์ชันที่หน้าเว็บเรียกได้ แต่ทำงานบนเซิร์ฟเวอร์)
// ใช้ฐานข้อมูลผ่าน: const db = await getDb();   (import { getDb, schema } from "@/server/db")
//
// ฟังก์ชันที่ต้องเขียน (ทำทีละข้อ):
// 1. reserveOrderNumber()      — ขอเลขคำสั่งซื้อใหม่จาก order_number_seq → "ENG-000001"
//                                 (ใช้แทน getNextOrderNumber() ใน src/lib/mockOrderStore.ts)
// 2. getMyOrders()             — ดึงคำสั่งซื้อของผู้ใช้ที่ล็อกอินอยู่ เรียงใหม่ → เก่า
//                                 (ใช้แทน useOrders() ในหน้า คำสั่งซื้อของฉัน)
// 3. getAllOrdersForAdmin()    — ดึงทุกคำสั่งซื้อ + ชื่อ/รหัสนักศึกษา + ข้อมูลสลิปล่าสุด (ไม่รวมตัวไฟล์)
// 4. setOrderStatus(id, status) — แอดมินกดอนุมัติ ("verified") / ปฏิเสธ ("rejected")
//
// ข้อควรจำ: คำนวณราคาบนเซิร์ฟเวอร์เสมอ (ห้ามเชื่อยอดเงินที่ส่งมาจากหน้าเว็บ)
"use server";

import { calculateTotal, isValidQuantity, isValidSize } from "@/lib/pricing";
import { createPromptPayQrDataUrl, isValidPromptPayId } from "@/server/services/promptpay";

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
