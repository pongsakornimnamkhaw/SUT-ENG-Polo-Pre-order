// Server Actions ของสลิปการโอนเงิน
"use server";

import { eq, sql } from "drizzle-orm";
import { getDb, schema } from "@/server/db";
import { requireUser } from "@/server/auth/session";
import {
  BANK_CODES,
  MAX_QUANTITY,
  MIN_QUANTITY,
  SIZES,
  SLIP_MAX_BYTES,
  SLIP_TYPES,
  UNIT_PRICE,
  type ShirtSize,
} from "@/lib/product";

/** ผลลัพธ์: สำเร็จ หรือ รหัสข้อผิดพลาด (ข้อความแต่ละภาษาอยู่ใน messages ที่ SlipPage.errors.<รหัส>) */
export type SubmitSlipResult =
  | { ok: true }
  | { ok: false; error: "invalidInput" | "invalidFile" | "orderNotFound" | "alreadySubmitted" | "serverError" };

/**
 * เรียกจากหน้าอัปโหลดสลิปตอนกด "ยืนยันการสั่งจอง"
 * - คำสั่งซื้อใหม่: บันทึกตาราง orders + slips พร้อมกัน (สำเร็จทั้งคู่ หรือไม่บันทึกเลย)
 * - คำสั่งซื้อเดิมที่ "ข้อมูลไม่ถูกต้อง": บันทึกสลิปใหม่และเปลี่ยนสถานะกลับเป็น "รอตรวจสอบ"
 */
export async function submitOrderWithSlip(formData: FormData): Promise<SubmitSlipResult> {
  const user = await requireUser();

  // ---------- ตรวจข้อมูลทุกช่องบนเซิร์ฟเวอร์ ----------
  const orderNumber = String(formData.get("orderNumber") ?? "");
  const size = String(formData.get("size") ?? "") as ShirtSize;
  const quantity = Number(formData.get("quantity"));
  const transferDate = String(formData.get("transferDate") ?? "");
  const transferTime = String(formData.get("transferTime") ?? "");
  const amount = Number(String(formData.get("amount") ?? "").replace(/,/g, ""));
  const bankCode = String(formData.get("bank") ?? "");
  const file = formData.get("slip");

  const transferredAt = new Date(`${transferDate}T${transferTime}:00+07:00`); // เวลาประเทศไทย
  const inputValid =
    /^ENG-\d{6}$/.test(orderNumber) &&
    SIZES.includes(size) &&
    Number.isInteger(quantity) &&
    quantity >= MIN_QUANTITY &&
    quantity <= MAX_QUANTITY &&
    /^\d{4}-\d{2}-\d{2}$/.test(transferDate) &&
    /^\d{2}:\d{2}$/.test(transferTime) &&
    !Number.isNaN(transferredAt.getTime()) &&
    transferredAt.getTime() < Date.now() + 24 * 60 * 60 * 1000 && // โอนในอนาคตไม่ได้
    Number.isFinite(amount) &&
    amount > 0 &&
    amount < 1_000_000 &&
    (BANK_CODES as readonly string[]).includes(bankCode);
  if (!inputValid) return { ok: false, error: "invalidInput" };

  if (!(file instanceof File) || file.size === 0 || file.size > SLIP_MAX_BYTES || !SLIP_TYPES.includes(file.type)) {
    return { ok: false, error: "invalidFile" };
  }

  try {
    const db = await getDb();

    // เลขคำสั่งซื้อต้องเป็นเลขที่ระบบออกให้แล้วเท่านั้น (กันการพิมพ์เลขเองใน URL)
    const seq = await db.execute(sql`select last_value from order_number_seq`);
    const lastIssued = Number((seq.rows[0] as { last_value: string | number }).last_value);
    if (Number(orderNumber.slice(4)) > lastIssued) return { ok: false, error: "orderNotFound" };

    const slipValues = {
      transferredAt,
      amount: amount.toFixed(2),
      bankCode,
      fileName: file.name.slice(0, 200),
      mimeType: file.type,
      fileSize: file.size,
      fileData: Buffer.from(await file.arrayBuffer()),
    };

    const [existing] = await db
      .select({ id: schema.orders.id, userId: schema.orders.userId, status: schema.orders.status })
      .from(schema.orders)
      .where(eq(schema.orders.orderNumber, orderNumber))
      .limit(1);

    if (existing) {
      if (existing.userId !== user.id) return { ok: false, error: "orderNotFound" };
      if (existing.status !== "rejected") return { ok: false, error: "alreadySubmitted" };
      // ส่งสลิปใหม่หลัง "ข้อมูลไม่ถูกต้อง"
      await db.transaction(async (tx) => {
        await tx.insert(schema.slips).values({ orderId: existing.id, ...slipValues });
        await tx
          .update(schema.orders)
          .set({ status: "pending", rejectionReason: null, updatedAt: new Date() })
          .where(eq(schema.orders.id, existing.id));
      });
      return { ok: true };
    }

    // คำสั่งซื้อใหม่ — ราคาคำนวณจากเซิร์ฟเวอร์ ไม่ใช้ค่าจากหน้าเว็บ
    await db.transaction(async (tx) => {
      const [order] = await tx
        .insert(schema.orders)
        .values({
          orderNumber,
          userId: user.id,
          size,
          quantity,
          unitPrice: UNIT_PRICE,
          totalAmount: UNIT_PRICE * quantity,
        })
        .returning({ id: schema.orders.id });
      await tx.insert(schema.slips).values({ orderId: order.id, ...slipValues });
    });
    return { ok: true };
  } catch (error) {
    console.error("submitOrderWithSlip failed", error);
    return { ok: false, error: "serverError" };
  }
}
