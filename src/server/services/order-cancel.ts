// นักศึกษายกเลิกคำสั่งซื้อของตัวเอง
import "server-only";
import { and, eq } from "drizzle-orm";
import type { Database } from "@/server/db";
import { orders } from "@/server/db/schema";

export type CancelOrderResult = { ok: true } | { ok: false; error: "notFound" | "notCancellable" };

/**
 * ยกเลิกได้เฉพาะคำสั่งซื้อของตัวเองที่แอดมินยังไม่อนุมัติ (รอตรวจสอบ / ข้อมูลไม่ถูกต้อง)
 * ไม่ลบข้อมูล: เปลี่ยนสถานะเป็น cancelled — สลิปยังอยู่ให้แอดมินใช้ประกอบการคืนเงิน และไม่นับเป็นยอดสั่งผลิต
 */
export async function cancelOwnOrder(
  db: Database,
  input: { userId: string; orderId: string }
): Promise<CancelOrderResult> {
  return db.transaction(async (tx) => {
    // ล็อกแถวไว้ กันชนกับแอดมินที่กำลังกดอนุมัติพร้อมกัน
    const [order] = await tx
      .select({ status: orders.status })
      .from(orders)
      .where(and(eq(orders.id, input.orderId), eq(orders.userId, input.userId)))
      .limit(1)
      .for("update");

    if (!order) return { ok: false, error: "notFound" } as const;
    if (order.status !== "pending" && order.status !== "rejected") return { ok: false, error: "notCancellable" } as const;

    const now = new Date();
    await tx
      .update(orders)
      .set({ status: "cancelled", cancelledAt: now, rejectionReason: null, updatedAt: now })
      .where(eq(orders.id, input.orderId));
    return { ok: true } as const;
  });
}
