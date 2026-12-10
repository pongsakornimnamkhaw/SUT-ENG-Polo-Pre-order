// แก้ไขคำสั่งซื้อโดยตรงโดย super admin (เช่น นักศึกษาสั่งไซซ์ผิด, กดอนุมัติผิดคน, บันทึกรับเสื้อผิด)
// ทุกการแก้ไขต้องมีหมายเหตุ และบันทึกค่าก่อน/หลังลง admin_logs ใน transaction เดียวกัน
import "server-only";
import { eq } from "drizzle-orm";
import type { Database } from "@/server/db";
import { orders, type Order } from "@/server/db/schema";
import { isValidQuantity, isValidSize, type Size } from "@/lib/pricing";
import { MAX_REJECTION_REASON_LENGTH } from "@/lib/product";
import { writeAdminLog } from "@/server/services/admin-log";
import type { Actor } from "@/server/services/admin-accounts";

export const EDIT_NOTE_MAX = 500;

export type EditOrderInput = {
  actor: Actor;
  orderId: string;
  size: Size;
  quantity: number;
  status: Order["status"];
  /** เหตุผลที่ปฏิเสธ (ใช้เฉพาะเมื่อ status = rejected) */
  rejectionReason?: string | null;
  /** true = รับเสื้อแล้ว (ใช้ได้เฉพาะเมื่อ status = verified) */
  pickedUp: boolean;
  /** เหตุผลที่แก้ไข — บังคับกรอก เพื่อให้ตรวจย้อนหลังได้ */
  note: string;
};

export type EditOrderError =
  | "notFound"
  | "invalidSize"
  | "invalidQuantity"
  | "invalidStatus"
  | "reasonRequired"
  | "reasonTooLong"
  | "pickupNeedsVerified"
  | "noteRequired"
  | "noteTooLong";

export type EditOrderResult =
  | { ok: true; changed: boolean }
  | { ok: false; error: EditOrderError };

type ChangeValue = string | number | boolean | null;

/**
 * แก้ไขคำสั่งซื้อ: ไซซ์ จำนวน (ยอดรวมคำนวณใหม่จากราคาต่อตัว ณ ตอนสั่ง) สถานะ เหตุผลปฏิเสธ และการรับเสื้อ
 * - ไม่มีอะไรเปลี่ยน → { ok: true, changed: false } โดยไม่บันทึกประวัติ
 * - รับเสื้อแล้วได้เฉพาะสถานะ verified (สถานะอื่นจะล้างการรับเสื้อให้อัตโนมัติ ถ้าไม่ได้ติ๊ก)
 */
export async function editOrder(db: Database, input: EditOrderInput): Promise<EditOrderResult> {
  const note = input.note.trim();
  const reason = input.status === "rejected" ? (input.rejectionReason ?? "").trim() : "";

  if (!isValidSize(input.size)) return { ok: false, error: "invalidSize" };
  if (!isValidQuantity(input.quantity)) return { ok: false, error: "invalidQuantity" };
  if (!["pending", "verified", "rejected", "cancelled"].includes(input.status)) return { ok: false, error: "invalidStatus" };
  if (reason.length > MAX_REJECTION_REASON_LENGTH) return { ok: false, error: "reasonTooLong" };
  if (input.pickedUp && input.status !== "verified") return { ok: false, error: "pickupNeedsVerified" };
  if (!note) return { ok: false, error: "noteRequired" };
  if (note.length > EDIT_NOTE_MAX) return { ok: false, error: "noteTooLong" };

  return db.transaction(async (tx) => {
    // FOR UPDATE = ล็อกแถวนี้ไว้จนจบ กันชนกับแอดมินคนอื่นที่กำลังอนุมัติหรือส่งมอบเสื้อ
    const [order] = await tx.select().from(orders).where(eq(orders.id, input.orderId)).limit(1).for("update");
    if (!order) return { ok: false, error: "notFound" } as const;
    // เพิ่งเปลี่ยนเป็น "ข้อมูลไม่ถูกต้อง" → ต้องบอกเหตุผลให้นักศึกษา
    // (คำสั่งซื้อเก่าที่ถูกปฏิเสธไว้ก่อนมีระบบเหตุผล แก้ฟิลด์อื่นได้โดยไม่ต้องเติมเหตุผล)
    if (input.status === "rejected" && order.status !== "rejected" && !reason) {
      return { ok: false, error: "reasonRequired" } as const;
    }

    const next = {
      size: input.size,
      quantity: input.quantity,
      totalAmount: order.unitPrice * input.quantity + order.shippingFee,
      status: input.status,
      rejectionReason: input.status === "rejected" && reason ? reason : null,
      pickedUp: input.pickedUp,
    };
    const prev = {
      size: order.size,
      quantity: order.quantity,
      totalAmount: order.totalAmount,
      status: order.status,
      rejectionReason: order.rejectionReason,
      pickedUp: order.pickedUpAt !== null,
    };

    const changes: Record<string, { from: ChangeValue; to: ChangeValue }> = {};
    for (const key of Object.keys(next) as (keyof typeof next)[]) {
      if (prev[key] !== next[key]) changes[key] = { from: prev[key], to: next[key] };
    }
    if (Object.keys(changes).length === 0) return { ok: true, changed: false } as const;

    const now = new Date();
    await tx
      .update(orders)
      .set({
        size: next.size,
        quantity: next.quantity,
        totalAmount: next.totalAmount,
        status: next.status,
        rejectionReason: next.rejectionReason,
        // รับเสื้อเดิมอยู่แล้ว → เก็บเวลา/ผู้ส่งมอบเดิมไว้ / เพิ่งติ๊ก → บันทึกว่า super admin เป็นผู้ส่งมอบ
        pickedUpAt: next.pickedUp ? (order.pickedUpAt ?? now) : null,
        pickedUpBy: next.pickedUp ? (order.pickedUpAt ? order.pickedUpBy : input.actor.id) : null,
        // หากเปลี่ยนสถานะจาก verified เป็นอื่น ๆ ให้ล้างสถานะการจัดส่งพัสดุด้วย
        ...(next.status !== "verified"
          ? { shippedAt: null, shippedBy: null, trackingNumber: null }
          : {}),
        // ยกเลิก: เก็บเวลาที่ยกเลิกเดิมไว้ถ้ามี / สถานะอื่น: ล้างทิ้ง
        cancelledAt: next.status === "cancelled" ? (order.cancelledAt ?? now) : null,
        updatedAt: now,
      })
      .where(eq(orders.id, input.orderId));

    await writeAdminLog(tx, {
      adminId: input.actor.id,
      adminName: input.actor.fullName,
      action: "order_edited",
      orderId: input.orderId,
      details: { orderNumber: order.orderNumber, changes, note },
    });

    return { ok: true, changed: true } as const;
  });
}
