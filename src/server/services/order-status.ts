// เปลี่ยนสถานะคำสั่งซื้อโดยแอดมิน + บันทึกประวัติลง admin_logs
import "server-only";
import { desc, eq } from "drizzle-orm";
import type { Database } from "@/server/db";
import { orders, slips } from "@/server/db/schema";
import { writeAdminLog } from "@/server/services/admin-log";

export type ChangeOrderStatusInput = {
  /** id ของแอดมินที่กด (จาก requireAdmin()) */
  adminId: string;
  /** ชื่อแอดมิน (จาก requireAdmin().fullName) เก็บลงประวัติ */
  adminName: string;
  orderId: string;
  /** อนุมัติ = "verified", ปฏิเสธ = "rejected" */
  status: "verified" | "rejected";
  /** เหตุผลที่ปฏิเสธสลิป (จะถูกล้างเป็น null เมื่ออนุมัติ) */
  rejectionReason?: string | null;
  /** id ของสลิปล่าสุดที่แอดมินกำลังดูอยู่ — ใช้กันกดอนุมัติ/ปฏิเสธชนกับตอนนักศึกษาอัปเดตสลิปใหม่ */
  expectedSlipId?: string | null;
};

export type ChangeOrderStatusResult =
  | { ok: true }
  | { ok: false; error: "notFound" | "slipChanged" | "cancelled" };

/**
 * เปลี่ยนสถานะและบันทึกประวัติใน transaction เดียวกัน (สำเร็จทั้งคู่ หรือไม่บันทึกเลย)
 * - ไม่พบคำสั่งซื้อ → { ok: false, error: "notFound" }
 * - สลิปล่าสุดเปลี่ยนไปแล้วระหว่างที่แอดมินเปิดดู → { ok: false, error: "slipChanged" }
 * - สถานะเท่าเดิม → { ok: true } โดยไม่แก้อะไรและไม่บันทึกประวัติ
 * - บันทึกประวัติไม่สำเร็จ → throw และสถานะไม่เปลี่ยน
 */
export async function changeOrderStatus(
  db: Database,
  input: ChangeOrderStatusInput
): Promise<ChangeOrderStatusResult> {
  return db.transaction(async (tx) => {
    // FOR UPDATE = ล็อกแถวนี้ไว้จนจบ transaction กันแอดมิน 2 คนกดพร้อมกันหรือชนกับตอนนักศึกษาแก้สลิป
    const [order] = await tx
      .select({ status: orders.status, orderNumber: orders.orderNumber })
      .from(orders)
      .where(eq(orders.id, input.orderId))
      .limit(1)
      .for("update");

    if (!order) return { ok: false, error: "notFound" };
    // นักศึกษายกเลิกไปแล้ว → แอดมินอนุมัติ/ปฏิเสธไม่ได้ (ถ้าจำเป็นจริง ให้ super admin แก้ไขคำสั่งซื้อ)
    if (order.status === "cancelled") return { ok: false, error: "cancelled" };
    if (order.status === input.status) return { ok: true };

    if (input.expectedSlipId !== undefined) {
      const [latestSlip] = await tx
        .select({ id: slips.id })
        .from(slips)
        .where(eq(slips.orderId, input.orderId))
        .orderBy(desc(slips.createdAt), desc(slips.id))
        .limit(1);
      const actualSlipId = latestSlip?.id ?? null;
      if (actualSlipId !== (input.expectedSlipId ?? null)) {
        return { ok: false, error: "slipChanged" };
      }
    }

    await tx
      .update(orders)
      .set({
        status: input.status,
        rejectionReason: input.status === "rejected" ? (input.rejectionReason ?? null) : null,
        ...(input.status === "rejected"
          ? {
              pickedUpAt: null,
              pickedUpBy: null,
              shippedAt: null,
              shippedBy: null,
              trackingNumber: null,
            }
          : {}),
        updatedAt: new Date(),
      })
      .where(eq(orders.id, input.orderId));

    await writeAdminLog(tx, {
      adminId: input.adminId,
      adminName: input.adminName,
      action: "order_status_changed",
      orderId: input.orderId,
      details: { orderNumber: order.orderNumber, from: order.status, to: input.status },
    });

    return { ok: true };
  });
}
