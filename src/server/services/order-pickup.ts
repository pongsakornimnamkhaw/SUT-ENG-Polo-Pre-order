// เปลี่ยนสถานะการรับเสื้อ (รับเสื้อแล้ว / ยกเลิกการรับเสื้อ) โดยแอดมิน + บันทึกประวัติลง admin_logs
import "server-only";
import { eq } from "drizzle-orm";
import type { Database } from "@/server/db";
import { orders } from "@/server/db/schema";
import { writeAdminLog } from "@/server/services/admin-log";

export type UpdateOrderPickupInput = {
  /** id ของแอดมินที่กด (จาก requireAdmin()) */
  adminId: string;
  /** ชื่อแอดมิน (จาก requireAdmin().fullName) เก็บลงประวัติ */
  adminName: string;
  orderId: string;
  /** true = รับเสื้อแล้ว, false = ยกเลิกการรับเสื้อ (คืนสถานะพร้อมรับเสื้อ) */
  pickedUp: boolean;
};

export type UpdateOrderPickupResult =
  | { ok: true; pickedUpAt: Date | null }
  | { ok: false; error: "notFound" | "notVerified" | "notPickupOrder" };

/**
 * บันทึกการรับเสื้อ (หรือยกเลิกการรับเสื้อ) พร้อมบันทึกประวัติลง admin_logs ใน transaction เดียวกัน
 * - ไม่พบคำสั่งซื้อ → { ok: false, error: "notFound" }
 * - คำสั่งซื้อยังไม่ได้รับอนุมัติสลิป (status !== "verified") → { ok: false, error: "notVerified" }
 * - สถานะการรับเสื้อเท่าเดิมอยู่แล้ว → { ok: true, pickedUpAt } โดยไม่เขียนประวัติซ้ำ
 */
export async function updateOrderPickup(
  db: Database,
  input: UpdateOrderPickupInput
): Promise<UpdateOrderPickupResult> {
  return db.transaction(async (tx) => {
    const [order] = await tx
      .select({
        status: orders.status,
        deliveryMethod: orders.deliveryMethod,
        orderNumber: orders.orderNumber,
        pickedUpAt: orders.pickedUpAt,
      })
      .from(orders)
      .where(eq(orders.id, input.orderId))
      .limit(1)
      .for("update");

    if (!order) {
      return { ok: false, error: "notFound" };
    }

    if (order.deliveryMethod !== "pickup") {
      return { ok: false, error: "notPickupOrder" };
    }

    if (order.status !== "verified") {
      return { ok: false, error: "notVerified" };
    }

    const alreadyPickedUp = order.pickedUpAt !== null;
    if (alreadyPickedUp === input.pickedUp) {
      return { ok: true, pickedUpAt: order.pickedUpAt };
    }

    const now = new Date();
    const nextPickedUpAt = input.pickedUp ? now : null;
    const nextPickedUpBy = input.pickedUp ? input.adminId : null;

    await tx
      .update(orders)
      .set({
        pickedUpAt: nextPickedUpAt,
        pickedUpBy: nextPickedUpBy,
        updatedAt: now,
      })
      .where(eq(orders.id, input.orderId));

    await writeAdminLog(tx, {
      adminId: input.adminId,
      adminName: input.adminName,
      action: "order_picked_up",
      orderId: input.orderId,
      details: {
        orderNumber: order.orderNumber,
        pickedUp: input.pickedUp,
      },
    });

    return { ok: true, pickedUpAt: nextPickedUpAt };
  });
}

