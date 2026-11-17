// เปลี่ยนสถานะคำสั่งซื้อโดยแอดมิน + บันทึกประวัติลง admin_logs
import "server-only";
import { eq } from "drizzle-orm";
import type { Database } from "@/server/db";
import { orders } from "@/server/db/schema";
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
};

/**
 * เปลี่ยนสถานะและบันทึกประวัติใน transaction เดียวกัน (สำเร็จทั้งคู่ หรือไม่บันทึกเลย)
 * - ไม่พบคำสั่งซื้อ → { ok: false }
 * - สถานะเท่าเดิม → { ok: true } โดยไม่แก้อะไรและไม่บันทึกประวัติ
 * - บันทึกประวัติไม่สำเร็จ → throw และสถานะไม่เปลี่ยน
 */
export async function changeOrderStatus(
  db: Database,
  input: ChangeOrderStatusInput
): Promise<{ ok: boolean }> {
  return db.transaction(async (tx) => {
    // FOR UPDATE = ล็อกแถวนี้ไว้จนจบ transaction กันแอดมิน 2 คนกดพร้อมกันแล้วประวัติ "from" ผิด
    const [order] = await tx
      .select({ status: orders.status, orderNumber: orders.orderNumber })
      .from(orders)
      .where(eq(orders.id, input.orderId))
      .limit(1)
      .for("update");

    if (!order) return { ok: false };
    if (order.status === input.status) return { ok: true };

    await tx
      .update(orders)
      .set({
        status: input.status,
        rejectionReason: input.status === "rejected" ? (input.rejectionReason ?? null) : null,
        ...(input.status === "rejected" ? { pickedUpAt: null, pickedUpBy: null } : {}),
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
