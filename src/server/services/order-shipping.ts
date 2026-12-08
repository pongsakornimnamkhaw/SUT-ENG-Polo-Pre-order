// เปลี่ยนสถานะการจัดส่งพัสดุ (จัดส่งแล้ว / อัปเดตเลขพัสดุ / ยกเลิกการจัดส่ง) โดยแอดมิน + บันทึกประวัติลง admin_logs
import "server-only";
import { eq } from "drizzle-orm";
import type { Database } from "@/server/db";
import { orders } from "@/server/db/schema";
import { MAX_TRACKING_NUMBER_LENGTH } from "@/lib/shipping";
import { writeAdminLog } from "@/server/services/admin-log";

export type UpdateOrderShippingInput = {
  /** id ของแอดมินที่กด (จาก requireAdmin()) */
  adminId: string;
  /** ชื่อแอดมิน (จาก requireAdmin().fullName) เก็บลงประวัติ */
  adminName: string;
  orderId: string;
  /** true = จัดส่งพัสดุแล้ว (หรืออัปเดตเลขพัสดุ), false = ยกเลิกสถานะจัดส่ง */
  shipped: boolean;
  /** เลขพัสดุ (บังคับกรอกเมื่อ shipped = true) */
  trackingNumber?: string | null;
};

export type UpdateOrderShippingResult =
  | { ok: true; shippedAt: Date | null; trackingNumber: string | null }
  | {
      ok: false;
      error:
        | "notFound"
        | "notShippingOrder"
        | "notVerified"
        | "trackingRequired"
        | "trackingTooLong";
    };

export async function updateOrderShipping(
  db: Database,
  input: UpdateOrderShippingInput
): Promise<UpdateOrderShippingResult> {
  return db.transaction(async (tx) => {
    const [order] = await tx
      .select({
        status: orders.status,
        deliveryMethod: orders.deliveryMethod,
        orderNumber: orders.orderNumber,
        shippedAt: orders.shippedAt,
        trackingNumber: orders.trackingNumber,
      })
      .from(orders)
      .where(eq(orders.id, input.orderId))
      .limit(1)
      .for("update");

    if (!order) {
      return { ok: false, error: "notFound" };
    }

    if (order.deliveryMethod !== "shipping") {
      return { ok: false, error: "notShippingOrder" };
    }

    if (order.status !== "verified") {
      return { ok: false, error: "notVerified" };
    }

    const now = new Date();

    if (input.shipped) {
      const trimmedTracking = (input.trackingNumber ?? "").trim();
      if (!trimmedTracking) {
        return { ok: false, error: "trackingRequired" };
      }
      if (trimmedTracking.length > MAX_TRACKING_NUMBER_LENGTH) {
        return { ok: false, error: "trackingTooLong" };
      }

      if (order.shippedAt !== null && order.trackingNumber === trimmedTracking) {
        return {
          ok: true,
          shippedAt: order.shippedAt,
          trackingNumber: order.trackingNumber,
        };
      }

      const nextShippedAt = order.shippedAt ?? now;

      await tx
        .update(orders)
        .set({
          shippedAt: nextShippedAt,
          shippedBy: input.adminId,
          trackingNumber: trimmedTracking,
          updatedAt: now,
        })
        .where(eq(orders.id, input.orderId));

      await writeAdminLog(tx, {
        adminId: input.adminId,
        adminName: input.adminName,
        action: "order_shipped",
        orderId: input.orderId,
        details: {
          orderNumber: order.orderNumber,
          shipped: true,
          trackingNumber: trimmedTracking,
        },
      });

      return {
        ok: true,
        shippedAt: nextShippedAt,
        trackingNumber: trimmedTracking,
      };
    }

    if (order.shippedAt === null && order.trackingNumber === null) {
      return { ok: true, shippedAt: null, trackingNumber: null };
    }

    await tx
      .update(orders)
      .set({
        shippedAt: null,
        shippedBy: null,
        trackingNumber: null,
        updatedAt: now,
      })
      .where(eq(orders.id, input.orderId));

    await writeAdminLog(tx, {
      adminId: input.adminId,
      adminName: input.adminName,
      action: "order_shipped",
      orderId: input.orderId,
      details: {
        orderNumber: order.orderNumber,
        shipped: false,
      },
    });

    return { ok: true, shippedAt: null, trackingNumber: null };
  });
}
