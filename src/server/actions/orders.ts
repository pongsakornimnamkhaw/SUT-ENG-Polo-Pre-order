// Server Actions ของคำสั่งซื้อ (ฟังก์ชันที่หน้าเว็บเรียกได้ แต่ทำงานบนเซิร์ฟเวอร์)
// ส่วนการ "ดึงข้อมูล" มาแสดง อยู่ที่ src/server/queries/orders.ts
"use server";

import { and, eq, sql } from "drizzle-orm";
import { getDb, schema } from "@/server/db";
import { requireFinanceAdmin, requirePickupAdmin, requireUser } from "@/server/auth/session";
import { formatOrderNumber, MAX_REJECTION_REASON_LENGTH } from "@/lib/product";
import {
  calculateTotal,
  isValidDeliveryMethod,
  isValidQuantity,
  isValidSize,
  type DeliveryMethod,
  type Size,
} from "@/lib/pricing";
import type { ShippingAddressInput } from "@/lib/shipping";
import {
  createBillPaymentQrDataUrl,
  createPromptPayQrDataUrl,
  isValidBillerId,
  isValidBillerRef,
  isValidPromptPayId,
  normalizeBillerRef,
} from "@/server/services/promptpay";
import { changeOrderStatus } from "@/server/services/order-status";
import { updateOrderPickup } from "@/server/services/order-pickup";
import { updateOrderShipping } from "@/server/services/order-shipping";
import { cancelOwnOrder, type CancelOrderResult } from "@/server/services/order-cancel";
import { getOrderWindow } from "@/server/services/order-window";
import { getOrderWindowState } from "@/lib/order-window";
import { revalidatePath } from "next/cache";

export type ReserveOrderNumberResult =
  | { ok: true; orderNumber: string }
  | { ok: false; error: "orderClosed" | "orderNotOpen" };

/**
 * ขอเลขคำสั่งซื้อใหม่ เช่น "ENG-000001" (เรียกตอนกด "ถัดไป: ชำระเงิน" ในหน้าเลือกไซซ์)
 * นอกช่วงเปิดรับจอง → ไม่ออกเลขให้
 */
export async function reserveOrderNumber(): Promise<ReserveOrderNumberResult> {
  await requireUser();
  const db = await getDb();
  const state = getOrderWindowState(await getOrderWindow(db));
  if (state === "closed") return { ok: false, error: "orderClosed" };
  if (state === "upcoming") return { ok: false, error: "orderNotOpen" };
  // nextval = ขอเลขถัดไปจากตัวนับ ฐานข้อมูลรับประกันว่าไม่ซ้ำ แม้หลายคนกดพร้อมกัน
  const result = await db.execute(sql`select nextval('order_number_seq') as n`);
  const n = (result.rows[0] as { n: string | number }).n;
  return { ok: true, orderNumber: formatOrderNumber(n) };
}

/** นักศึกษายกเลิกคำสั่งซื้อของตัวเอง (เฉพาะที่ยังไม่ได้รับอนุมัติ) */
export async function cancelMyOrder(orderId: string): Promise<CancelOrderResult | { ok: false; error: "serverError" }> {
  const user = await requireUser();
  try {
    const db = await getDb();
    const result = await cancelOwnOrder(db, { userId: user.id, orderId });
    if (result.ok) revalidatePath("/[locale]/orders", "page");
    return result;
  } catch (error) {
    console.error("cancelMyOrder failed", error);
    return { ok: false, error: "serverError" };
  }
}

export type SetOrderStatusResult =
  | { ok: true }
  | { ok: false; error?: "invalidStatus" | "reasonRequired" | "reasonTooLong" | "notFound" | "slipChanged" | "cancelled" };

/**
 * แอดมินเปลี่ยนสถานะคำสั่งซื้อ: อนุมัติ = "verified", ปฏิเสธ = "rejected" (ต้องระบุเหตุผลทุกครั้ง)
 * ทุกครั้งที่สถานะเปลี่ยนจริง จะบันทึกลงตาราง admin_logs ว่าแอดมินคนไหนเปลี่ยน
 */
export async function setOrderStatus(
  orderId: string,
  status: "verified" | "rejected",
  rejectionReason?: string,
  expectedSlipId?: string | null
): Promise<SetOrderStatusResult> {
  // อยู่นอก try เพราะ requireFinanceAdmin() redirect ด้วยการ throw — ถ้าจับไว้ redirect จะไม่ทำงาน
  const admin = await requireFinanceAdmin();
  if (status !== "verified" && status !== "rejected") {
    return { ok: false, error: "invalidStatus" };
  }

  const trimmedReason = rejectionReason?.trim() ?? "";
  if (status === "rejected") {
    if (!trimmedReason) {
      return { ok: false, error: "reasonRequired" };
    }
    if (trimmedReason.length > MAX_REJECTION_REASON_LENGTH) {
      return { ok: false, error: "reasonTooLong" };
    }
  }

  try {
    const db = await getDb();
    const result = await changeOrderStatus(db, {
      adminId: admin.id,
      adminName: admin.fullName,
      orderId,
      status,
      rejectionReason: status === "rejected" ? trimmedReason : null,
      expectedSlipId,
    });
    return result.ok ? { ok: true } : { ok: false, error: result.error };
  } catch (error) {
    console.error("setOrderStatus failed", error);
    return { ok: false };
  }
}

export type SetOrderPickupResult =
  | { ok: true; pickedUpAt: string | null }
  | { ok: false; error?: "notFound" | "notVerified" | "notPickupOrder" };

/**
 * แอดมินบันทึกการรับเสื้อ (pickedUp = true) หรือยกเลิกการรับเสื้อ (pickedUp = false)
 * เฉพาะคำสั่งซื้อที่อนุมัติการชำระเงินแล้ว (status = "verified") เท่านั้น
 */
export async function setOrderPickupStatus(
  orderId: string,
  pickedUp: boolean
): Promise<SetOrderPickupResult> {
  const admin = await requirePickupAdmin();
  if (typeof pickedUp !== "boolean") {
    return { ok: false };
  }

  try {
    const db = await getDb();
    const result = await updateOrderPickup(db, {
      adminId: admin.id,
      adminName: admin.fullName,
      orderId,
      pickedUp,
    });
    if (!result.ok) {
      return { ok: false, error: result.error };
    }
    return {
      ok: true,
      pickedUpAt: result.pickedUpAt ? result.pickedUpAt.toISOString() : null,
    };
  } catch (error) {
    console.error("setOrderPickupStatus failed", error);
    return { ok: false };
  }
}

export type SetOrderShippingResult =
  | { ok: true; shippedAt: string | null; trackingNumber: string | null }
  | {
      ok: false;
      error?:
        | "notFound"
        | "notShippingOrder"
        | "notVerified"
        | "trackingRequired"
        | "trackingTooLong";
    };

/**
 * แอดมินบันทึกการจัดส่งพัสดุพร้อมเลขพัสดุ (shipped = true) หรือยกเลิกสถานะจัดส่ง (shipped = false)
 * เฉพาะคำสั่งซื้อที่เลือกจัดส่งพัสดุและอนุมัติการชำระเงินแล้ว (status = "verified") เท่านั้น
 */
export async function setOrderShippingStatus(
  orderId: string,
  shipped: boolean,
  trackingNumber?: string | null
): Promise<SetOrderShippingResult> {
  const admin = await requirePickupAdmin();
  if (typeof shipped !== "boolean") {
    return { ok: false };
  }

  try {
    const db = await getDb();
    const result = await updateOrderShipping(db, {
      adminId: admin.id,
      adminName: admin.fullName,
      orderId,
      shipped,
      trackingNumber,
    });
    if (!result.ok) {
      return { ok: false, error: result.error };
    }
    return {
      ok: true,
      shippedAt: result.shippedAt ? result.shippedAt.toISOString() : null,
      trackingNumber: result.trackingNumber,
    };
  } catch (error) {
    console.error("setOrderShippingStatus failed", error);
    return { ok: false };
  }
}

export type ExistingOrderDraft = {
  size: Size;
  quantity: number;
  unitPrice: number;
  deliveryMethod: DeliveryMethod;
  shippingFee: number;
  totalAmount: number;
  status: "pending" | "verified" | "rejected" | "cancelled";
  shipping: ShippingAddressInput | null;
};

/** ดึงข้อมูลออเดอร์ที่มีอยู่แล้วในฐานข้อมูลสำหรับผู้ใช้ปัจจุบัน (ใช้กรณีส่งสลิปใหม่หลัง rejected) */
export async function getExistingOrderDraft(orderNumber: string): Promise<ExistingOrderDraft | null> {
  const user = await requireUser();
  if (!/^ENG-\d{6}$/.test(orderNumber)) return null;

  const db = await getDb();
  const [order] = await db
    .select({
      size: schema.orders.size,
      quantity: schema.orders.quantity,
      unitPrice: schema.orders.unitPrice,
      deliveryMethod: schema.orders.deliveryMethod,
      shippingFee: schema.orders.shippingFee,
      totalAmount: schema.orders.totalAmount,
      status: schema.orders.status,
      recipientName: schema.orders.recipientName,
      recipientPhone: schema.orders.recipientPhone,
      shippingAddress: schema.orders.shippingAddress,
      shippingPostalCode: schema.orders.shippingPostalCode,
    })
    .from(schema.orders)
    .where(and(eq(schema.orders.orderNumber, orderNumber), eq(schema.orders.userId, user.id)))
    .limit(1);

  if (!order) return null;

  return {
    size: order.size,
    quantity: order.quantity,
    unitPrice: order.unitPrice,
    deliveryMethod: order.deliveryMethod,
    shippingFee: order.shippingFee,
    totalAmount: order.totalAmount,
    status: order.status,
    shipping:
      order.deliveryMethod === "shipping"
        ? {
            recipientName: order.recipientName ?? "",
            recipientPhone: order.recipientPhone ?? "",
            shippingAddress: order.shippingAddress ?? "",
            shippingPostalCode: order.shippingPostalCode ?? "",
          }
        : null,
  };
}

export type PaymentQrResult =
  | { ok: true; amount: number; qrDataUrl: string }
  | { ok: false; error: "invalidOrder" | "notConfigured" };

/**
 * สร้าง QR ชำระเงินที่ใส่ยอดตามจำนวนเสื้อและวิธีรับเสื้อ (รองรับ Bill Payment และ PromptPay)
 * ยอดคำนวณใหม่ที่เซิร์ฟเวอร์เสมอ ไม่รับยอดเงินจากเบราว์เซอร์
 */
export async function getPaymentQr(input: {
  size: string;
  quantity: number;
  deliveryMethod?: string;
  orderId?: string;
}): Promise<PaymentQrResult> {
  const method = input.deliveryMethod ?? "pickup";
  if (!isValidSize(input.size) || !isValidQuantity(input.quantity) || !isValidDeliveryMethod(method)) {
    return { ok: false, error: "invalidOrder" };
  }

  const amount = calculateTotal(input.quantity, method);

  const billerId = process.env.BILLER_ID?.trim() ?? "";
  if (billerId) {
    const ref1 = process.env.BILLER_REF1?.trim() ?? "";
    const orderRef2 = input.orderId ? normalizeBillerRef(input.orderId) : "";
    const envRef2 = process.env.BILLER_REF2?.trim() ?? "";
    const ref2 = orderRef2 || envRef2 || undefined;
    if (!isValidBillerId(billerId) || !isValidBillerRef(ref1) || (ref2 !== undefined && !isValidBillerRef(ref2))) {
      return { ok: false, error: "notConfigured" };
    }
    const qrDataUrl = await createBillPaymentQrDataUrl({ billerId, ref1, ref2 }, amount);
    return { ok: true, amount, qrDataUrl };
  }

  const promptPayId = process.env.PROMPTPAY_ID ?? "";
  if (!isValidPromptPayId(promptPayId)) {
    return { ok: false, error: "notConfigured" };
  }

  const qrDataUrl = await createPromptPayQrDataUrl(promptPayId, amount);
  return { ok: true, amount, qrDataUrl };
}
