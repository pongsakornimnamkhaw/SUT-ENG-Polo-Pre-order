// Server Actions ของคำสั่งซื้อ (ฟังก์ชันที่หน้าเว็บเรียกได้ แต่ทำงานบนเซิร์ฟเวอร์)
// ส่วนการ "ดึงข้อมูล" มาแสดง อยู่ที่ src/server/queries/orders.ts
"use server";

import { eq, sql } from "drizzle-orm";
import { getDb, schema } from "@/server/db";
import { requireAdmin, requireUser } from "@/server/auth/session";
import { formatOrderNumber } from "@/lib/product";

/** ขอเลขคำสั่งซื้อใหม่ เช่น "ENG-000001" (เรียกตอนกด "ถัดไป: ชำระเงิน" ในหน้าเลือกไซซ์) */
export async function reserveOrderNumber(): Promise<string> {
  await requireUser();
  const db = await getDb();
  // nextval = ขอเลขถัดไปจากตัวนับ ฐานข้อมูลรับประกันว่าไม่ซ้ำ แม้หลายคนกดพร้อมกัน
  const result = await db.execute(sql`select nextval('order_number_seq') as n`);
  const n = (result.rows[0] as { n: string | number }).n;
  return formatOrderNumber(n);
}

/** แอดมินเปลี่ยนสถานะคำสั่งซื้อ: อนุมัติ = "verified", ปฏิเสธ = "rejected" */
export async function setOrderStatus(
  orderId: string,
  status: "verified" | "rejected"
): Promise<{ ok: boolean }> {
  await requireAdmin();
  if (status !== "verified" && status !== "rejected") return { ok: false };

  const db = await getDb();
  const updated = await db
    .update(schema.orders)
    .set({ status, updatedAt: new Date() })
    .where(eq(schema.orders.id, orderId))
    .returning({ id: schema.orders.id });
  return { ok: updated.length === 1 };
}
