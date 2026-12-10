// Server Actions ของสลิปการโอนเงิน
"use server";

import { desc, eq, sql } from "drizzle-orm";
import { getDb, schema } from "@/server/db";
import { requireUser } from "@/server/auth/session";
import { getOrderWindow } from "@/server/services/order-window";
import { getOrderWindowState } from "@/lib/order-window";
import {
  BANK_CODES,
  calculateTotal,
  detectSlipMimeType,
  getShippingFee,
  isValidDeliveryMethod,
  MAX_QUANTITY,
  MIN_QUANTITY,
  SIZES,
  SLIP_MAX_BYTES,
  SLIP_TYPES,
  UNIT_PRICE,
  type DeliveryMethod,
  type ShirtSize,
} from "@/lib/product";
import { validateShippingFields, type ShippingFieldErrorKey } from "@/lib/shipping";

/** ผลลัพธ์: สำเร็จ หรือ รหัสข้อผิดพลาด (ข้อความแต่ละภาษาอยู่ใน messages ที่ SlipPage.errors.<รหัส>) */
export type SubmitSlipResult =
  | { ok: true }
  | {
      ok: false;
      error:
        | "invalidInput"
        | "invalidFile"
        | "invalidShipping"
        | "orderNotFound"
        | "alreadySubmitted"
        | "orderClosed"
        | "serverError";
    };

export type UpdateSlipResult =
  | { ok: true }
  | { ok: false; error: "invalidInput" | "invalidFile" | "orderNotFound" | "alreadyVerified" | "serverError" };

export type UpdateShippingAddressResult =
  | { ok: true }
  | {
      ok: false;
      error:
        | "invalidShipping"
        | "orderNotFound"
        | "notShippingOrder"
        | "alreadyShipped"
        | "serverError";
      fieldErrors?: Partial<Record<ShippingFieldErrorKey, true>>;
    };

function parseTransferFields(formData: FormData) {
  const orderNumber = String(formData.get("orderNumber") ?? "");
  const transferDate = String(formData.get("transferDate") ?? "");
  const transferTime = String(formData.get("transferTime") ?? "");
  const amount = Number(String(formData.get("amount") ?? "").replace(/,/g, ""));
  const bankCode = String(formData.get("bank") ?? "");

  const transferredAt = new Date(`${transferDate}T${transferTime}:00+07:00`); // เวลาประเทศไทย
  const valid =
    /^ENG-\d{6}$/.test(orderNumber) &&
    /^\d{4}-\d{2}-\d{2}$/.test(transferDate) &&
    /^\d{2}:\d{2}$/.test(transferTime) &&
    !Number.isNaN(transferredAt.getTime()) &&
    transferredAt.getTime() < Date.now() + 24 * 60 * 60 * 1000 && // โอนในอนาคตไม่ได้
    Number.isFinite(amount) &&
    amount > 0 &&
    amount < 1_000_000 &&
    (BANK_CODES as readonly string[]).includes(bankCode);

  if (!valid) return null;
  return { orderNumber, transferredAt, amount, bankCode };
}

type SlipFileFields = {
  fileName: string;
  mimeType: string;
  fileSize: number;
  fileData: Buffer;
};

async function readValidSlipFile(file: FormDataEntryValue | null): Promise<SlipFileFields | null> {
  if (!(file instanceof File) || file.size === 0 || file.size > SLIP_MAX_BYTES || !SLIP_TYPES.includes(file.type)) {
    return null;
  }
  const fileData = Buffer.from(await file.arrayBuffer());
  // ตรวจเนื้อไฟล์จริง: ต้องเป็น JPG/PNG/PDF จริง ไม่ใช่แค่ตั้งชื่อนามสกุลให้ดูเหมือน
  const detected = detectSlipMimeType(fileData);
  if (!detected) return null;
  return {
    fileName: file.name.slice(0, 200),
    // เก็บชนิดที่ตรวจได้จากเนื้อไฟล์ (ใช้ตอนส่งไฟล์กลับให้เบราว์เซอร์เปิด)
    mimeType: detected,
    fileSize: file.size,
    fileData,
  };
}

/**
 * เรียกจากหน้าอัปโหลดสลิปตอนกด "ยืนยันการสั่งจอง"
 * - คำสั่งซื้อใหม่: บันทึกตาราง orders + slips พร้อมกัน (สำเร็จทั้งคู่ หรือไม่บันทึกเลย)
 * - คำสั่งซื้อเดิมที่ "ข้อมูลไม่ถูกต้อง": บันทึกสลิปใหม่และเปลี่ยนสถานะกลับเป็น "รอตรวจสอบ"
 */
export async function submitOrderWithSlip(formData: FormData): Promise<SubmitSlipResult> {
  const user = await requireUser();

  // ---------- ตรวจข้อมูลการโอนและไฟล์สลิปบนเซิร์ฟเวอร์ ----------
  const transfer = parseTransferFields(formData);
  if (!transfer) {
    return { ok: false, error: "invalidInput" };
  }

  const slipFile = await readValidSlipFile(formData.get("slip"));
  if (!slipFile) {
    return { ok: false, error: "invalidFile" };
  }

  try {
    const db = await getDb();

    // เลขคำสั่งซื้อต้องเป็นเลขที่ระบบออกให้แล้วเท่านั้น (กันการพิมพ์เลขเองใน URL)
    const seq = await db.execute(sql`select last_value from order_number_seq`);
    const lastIssued = Number((seq.rows[0] as { last_value: string | number }).last_value);
    if (Number(transfer.orderNumber.slice(4)) > lastIssued) return { ok: false, error: "orderNotFound" };

    const slipValues = {
      transferredAt: transfer.transferredAt,
      amount: transfer.amount.toFixed(2),
      bankCode: transfer.bankCode,
      ...slipFile,
    };

    const [existing] = await db
      .select({ id: schema.orders.id, userId: schema.orders.userId, status: schema.orders.status })
      .from(schema.orders)
      .where(eq(schema.orders.orderNumber, transfer.orderNumber))
      .limit(1);

    if (existing) {
      if (existing.userId !== user.id) return { ok: false, error: "orderNotFound" };
      if (existing.status !== "rejected") return { ok: false, error: "alreadySubmitted" };
      // ส่งสลิปใหม่หลัง "ข้อมูลไม่ถูกต้อง" — คงข้อมูลไซซ์ วิธีรับเสื้อ ค่าส่ง และที่อยู่เดิมไว้ใน orders
      await db.transaction(async (tx) => {
        await tx.insert(schema.slips).values({ orderId: existing.id, ...slipValues });
        await tx
          .update(schema.orders)
          .set({ status: "pending", rejectionReason: null, updatedAt: new Date() })
          .where(eq(schema.orders.id, existing.id));
      });
      return { ok: true };
    }

    // คำสั่งซื้อใหม่ต้องอยู่ในช่วงเปิดรับจอง (ส่งสลิปใหม่ของคำสั่งซื้อเดิมด้านบนยังทำได้หลังปิดรับ)
    if (getOrderWindowState(await getOrderWindow(db)) !== "open") return { ok: false, error: "orderClosed" };

    // คำสั่งซื้อใหม่ — ตรวจไซซ์ จำนวน วิธีรับเสื้อ และข้อมูลที่อยู่ (ถ้าเลือกจัดส่งพัสดุ)
    const size = String(formData.get("size") ?? "") as ShirtSize;
    const quantity = Number(formData.get("quantity"));
    const rawDelivery = String(formData.get("deliveryMethod") ?? "pickup");
    if (
      !SIZES.includes(size) ||
      !Number.isInteger(quantity) ||
      quantity < MIN_QUANTITY ||
      quantity > MAX_QUANTITY ||
      !isValidDeliveryMethod(rawDelivery)
    ) {
      return { ok: false, error: "invalidInput" };
    }
    const deliveryMethod: DeliveryMethod = rawDelivery;

    let shippingValues: {
      recipientName: string | null;
      recipientPhone: string | null;
      shippingAddress: string | null;
      shippingPostalCode: string | null;
    } = {
      recipientName: null,
      recipientPhone: null,
      shippingAddress: null,
      shippingPostalCode: null,
    };

    if (deliveryMethod === "shipping") {
      const checkedShipping = validateShippingFields({
        recipientName: String(formData.get("recipientName") ?? ""),
        recipientPhone: String(formData.get("recipientPhone") ?? ""),
        shippingAddress: String(formData.get("shippingAddress") ?? ""),
        shippingPostalCode: String(formData.get("shippingPostalCode") ?? ""),
      });
      if (!checkedShipping.ok) {
        return { ok: false, error: "invalidShipping" };
      }
      shippingValues = checkedShipping.data;
    }

    const shippingFee = getShippingFee(deliveryMethod);
    const totalAmount = calculateTotal(quantity, deliveryMethod);

    // ราคาและค่าจัดส่งคำนวณจากเซิร์ฟเวอร์เสมอ ไม่ใช้ค่าจากหน้าเว็บ
    await db.transaction(async (tx) => {
      const [order] = await tx
        .insert(schema.orders)
        .values({
          orderNumber: transfer.orderNumber,
          userId: user.id,
          size,
          quantity,
          unitPrice: UNIT_PRICE,
          deliveryMethod,
          shippingFee,
          totalAmount,
          ...shippingValues,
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

/**
 * เรียกจาก OrderDetailModal เมื่อนักศึกษาแก้ไขข้อมูลการโอน/รูปสลิปขณะสถานะเป็น "pending" (หรือ "rejected")
 * - ห้ามแก้หากแอดมินอนุมัติ ("verified") ไปแล้ว (ล็อกแถวด้วย FOR UPDATE ป้องกันชนกับแอดมิน)
 * - บันทึกเป็นแถวใหม่ในตาราง slips เสมอ (เก็บประวัติเดิมไว้) หากไม่แนบไฟล์ใหม่จะคัดลอกไฟล์จากสลิปล่าสุด
 */
export async function updateOrderSlip(formData: FormData): Promise<UpdateSlipResult> {
  const user = await requireUser();

  const transfer = parseTransferFields(formData);
  if (!transfer) {
    return { ok: false, error: "invalidInput" };
  }

  const rawFile = formData.get("slip");
  const hasNewFile = rawFile instanceof File && rawFile.size > 0;
  let newSlipFile: SlipFileFields | null = null;
  if (hasNewFile) {
    newSlipFile = await readValidSlipFile(rawFile);
    if (!newSlipFile) {
      return { ok: false, error: "invalidFile" };
    }
  }

  try {
    const db = await getDb();

    return await db.transaction(async (tx) => {
      // ล็อกแถวคำสั่งซื้อไว้จนจบ transaction เพื่อไม่ให้ชนกับตอนแอดมินกดอนุมัติ/ปฏิเสธ
      const [existing] = await tx
        .select({ id: schema.orders.id, userId: schema.orders.userId, status: schema.orders.status })
        .from(schema.orders)
        .where(eq(schema.orders.orderNumber, transfer.orderNumber))
        .limit(1)
        .for("update");

      // คำสั่งซื้อที่ยกเลิกแล้ว แก้ไขสลิปไม่ได้
      if (!existing || existing.userId !== user.id || existing.status === "cancelled") {
        return { ok: false, error: "orderNotFound" };
      }
      if (existing.status === "verified") {
        return { ok: false, error: "alreadyVerified" };
      }

      let fileFields: SlipFileFields;
      if (newSlipFile) {
        fileFields = newSlipFile;
      } else {
        const [latestSlip] = await tx
          .select({
            fileName: schema.slips.fileName,
            mimeType: schema.slips.mimeType,
            fileSize: schema.slips.fileSize,
            fileData: schema.slips.fileData,
          })
          .from(schema.slips)
          .where(eq(schema.slips.orderId, existing.id))
          .orderBy(desc(schema.slips.createdAt), desc(schema.slips.id))
          .limit(1);

        if (!latestSlip) {
          return { ok: false, error: "invalidFile" };
        }
        fileFields = latestSlip;
      }

      await tx.insert(schema.slips).values({
        orderId: existing.id,
        transferredAt: transfer.transferredAt,
        amount: transfer.amount.toFixed(2),
        bankCode: transfer.bankCode,
        ...fileFields,
      });

      await tx
        .update(schema.orders)
        .set({ status: "pending", rejectionReason: null, updatedAt: new Date() })
        .where(eq(schema.orders.id, existing.id));

      return { ok: true };
    });
  } catch (error) {
    console.error("updateOrderSlip failed", error);
    return { ok: false, error: "serverError" };
  }
}

/**
 * เรียกจาก OrderDetailModal เมื่อนักศึกษาแก้ไขที่อยู่จัดส่งพัสดุ
 * - ล็อกวิธีรับเสื้อห้ามเปลี่ยน (ใช้ได้เฉพาะออเดอร์ที่ deliveryMethod = "shipping")
 * - แก้ไขได้จนกว่าแอดมินจะกดยืนยันจัดส่งแล้ว (shippedAt === null) และต้องยังไม่ถูกยกเลิก
 */
export async function updateOrderShippingAddress(
  formData: FormData
): Promise<UpdateShippingAddressResult> {
  const user = await requireUser();

  const orderNumber = String(formData.get("orderNumber") ?? "");
  if (!/^ENG-\d{6}$/.test(orderNumber)) {
    return { ok: false, error: "orderNotFound" };
  }

  const checked = validateShippingFields({
    recipientName: String(formData.get("recipientName") ?? ""),
    recipientPhone: String(formData.get("recipientPhone") ?? ""),
    shippingAddress: String(formData.get("shippingAddress") ?? ""),
    shippingPostalCode: String(formData.get("shippingPostalCode") ?? ""),
  });

  if (!checked.ok) {
    return { ok: false, error: "invalidShipping", fieldErrors: checked.fieldErrors };
  }

  try {
    const db = await getDb();

    return await db.transaction(async (tx) => {
      const [existing] = await tx
        .select({
          id: schema.orders.id,
          userId: schema.orders.userId,
          status: schema.orders.status,
          deliveryMethod: schema.orders.deliveryMethod,
          shippedAt: schema.orders.shippedAt,
        })
        .from(schema.orders)
        .where(eq(schema.orders.orderNumber, orderNumber))
        .limit(1)
        .for("update");

      if (!existing || existing.userId !== user.id || existing.status === "cancelled") {
        return { ok: false, error: "orderNotFound" };
      }
      if (existing.deliveryMethod !== "shipping") {
        return { ok: false, error: "notShippingOrder" };
      }
      if (existing.shippedAt !== null) {
        return { ok: false, error: "alreadyShipped" };
      }

      await tx
        .update(schema.orders)
        .set({
          recipientName: checked.data.recipientName,
          recipientPhone: checked.data.recipientPhone,
          shippingAddress: checked.data.shippingAddress,
          shippingPostalCode: checked.data.shippingPostalCode,
          updatedAt: new Date(),
        })
        .where(eq(schema.orders.id, existing.id));

      return { ok: true };
    });
  } catch (error) {
    console.error("updateOrderShippingAddress failed", error);
    return { ok: false, error: "serverError" };
  }
}
