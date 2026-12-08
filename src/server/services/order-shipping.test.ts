import { randomUUID } from "node:crypto";
import { eq } from "drizzle-orm";
import { beforeAll, describe, expect, it } from "vitest";
import type { Database } from "@/server/db";
import { adminLogs, orders } from "@/server/db/schema";
import { MAX_TRACKING_NUMBER_LENGTH } from "@/lib/shipping";
import { updateOrderShipping } from "@/server/services/order-shipping";
import {
  createTestDb,
  findOrder,
  seedAdmin,
  seedSampleOrders,
  seedShippingOrder,
} from "../../../test/helpers/test-db";

let db: Database;
let adminId: string;
let verifiedShippingId: string;
let pendingShippingId: string;

beforeAll(async () => {
  db = await createTestDb();
  await seedSampleOrders(db);
  adminId = await seedAdmin(db);

  verifiedShippingId = await seedShippingOrder(db, {
    orderNumber: "ENG-000010",
    status: "verified",
  });
  pendingShippingId = await seedShippingOrder(db, {
    orderNumber: "ENG-000011",
    status: "pending",
  });
}, 30_000);

function logsOf(orderId: string) {
  return db.select().from(adminLogs).where(eq(adminLogs.orderId, orderId));
}

describe("updateOrderShipping", () => {
  it("จัดส่งพัสดุสำหรับคำสั่งซื้อที่อนุมัติแล้ว → บันทึก shippedAt, shippedBy, trackingNumber และเขียนประวัติ", async () => {
    const result = await updateOrderShipping(db, {
      adminId,
      adminName: "เจ้าหน้าที่พัสดุ",
      orderId: verifiedShippingId,
      shipped: true,
      trackingNumber: "  EF123456789TH  ",
    });

    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.shippedAt).toBeInstanceOf(Date);
    expect(result.trackingNumber).toBe("EF123456789TH");

    const [after] = await db
      .select({
        shippedAt: orders.shippedAt,
        shippedBy: orders.shippedBy,
        trackingNumber: orders.trackingNumber,
      })
      .from(orders)
      .where(eq(orders.id, verifiedShippingId));

    expect(after.shippedAt).toBeInstanceOf(Date);
    expect(after.shippedBy).toBe(adminId);
    expect(after.trackingNumber).toBe("EF123456789TH");

    const logs = await logsOf(verifiedShippingId);
    expect(logs).toHaveLength(1);
    expect(logs[0]).toMatchObject({
      adminId,
      adminName: "เจ้าหน้าที่พัสดุ",
      action: "order_shipped",
      orderId: verifiedShippingId,
      details: {
        orderNumber: "ENG-000010",
        shipped: true,
        trackingNumber: "EF123456789TH",
      },
    });
  });

  it("บันทึกซ้ำด้วยเลขพัสดุเดิม → idempotent ไม่สร้างประวัติซ้ำ", async () => {
    const result = await updateOrderShipping(db, {
      adminId,
      adminName: "เจ้าหน้าที่พัสดุ",
      orderId: verifiedShippingId,
      shipped: true,
      trackingNumber: "EF123456789TH",
    });

    expect(result.ok).toBe(true);
    expect(await logsOf(verifiedShippingId)).toHaveLength(1);
  });

  it("แก้ไขเลขพัสดุใหม่เมื่อจัดส่งแล้ว → อัปเดต trackingNumber โดยคง shippedAt เดิมและบันทึกประวัติเพิ่ม", async () => {
    const [before] = await db
      .select({ shippedAt: orders.shippedAt })
      .from(orders)
      .where(eq(orders.id, verifiedShippingId));

    const result = await updateOrderShipping(db, {
      adminId,
      adminName: "เจ้าหน้าที่พัสดุ",
      orderId: verifiedShippingId,
      shipped: true,
      trackingNumber: "TH999888777",
    });

    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.trackingNumber).toBe("TH999888777");
    expect(result.shippedAt?.getTime()).toBe(before.shippedAt?.getTime());
    expect(await logsOf(verifiedShippingId)).toHaveLength(2);
  });

  it("ยกเลิกการจัดส่ง (shipped: false) → ล้าง shippedAt/shippedBy/trackingNumber และเขียนประวัติ", async () => {
    const result = await updateOrderShipping(db, {
      adminId,
      adminName: "เจ้าหน้าที่พัสดุ",
      orderId: verifiedShippingId,
      shipped: false,
    });

    expect(result).toEqual({ ok: true, shippedAt: null, trackingNumber: null });

    const [after] = await db
      .select({
        shippedAt: orders.shippedAt,
        shippedBy: orders.shippedBy,
        trackingNumber: orders.trackingNumber,
      })
      .from(orders)
      .where(eq(orders.id, verifiedShippingId));
    expect(after).toEqual({ shippedAt: null, shippedBy: null, trackingNumber: null });

    const logs = await logsOf(verifiedShippingId);
    expect(logs).toHaveLength(3);
    expect(logs[2]).toMatchObject({
      action: "order_shipped",
      details: { orderNumber: "ENG-000010", shipped: false },
    });
  });

  it("ไม่กรอกเลขพัสดุหรือยาวเกินกำหนด → trackingRequired / trackingTooLong", async () => {
    expect(
      await updateOrderShipping(db, {
        adminId,
        adminName: "เจ้าหน้าที่พัสดุ",
        orderId: verifiedShippingId,
        shipped: true,
        trackingNumber: "   ",
      }),
    ).toEqual({ ok: false, error: "trackingRequired" });

    expect(
      await updateOrderShipping(db, {
        adminId,
        adminName: "เจ้าหน้าที่พัสดุ",
        orderId: verifiedShippingId,
        shipped: true,
        trackingNumber: "X".repeat(MAX_TRACKING_NUMBER_LENGTH + 1),
      }),
    ).toEqual({ ok: false, error: "trackingTooLong" });
  });

  it("คำสั่งซื้อแบบรับเอง (pickup) → notShippingOrder", async () => {
    const pickupOrder = await findOrder(db, "ENG-000001");
    expect(
      await updateOrderShipping(db, {
        adminId,
        adminName: "เจ้าหน้าที่พัสดุ",
        orderId: pickupOrder.id,
        shipped: true,
        trackingNumber: "EF111111111TH",
      }),
    ).toEqual({ ok: false, error: "notShippingOrder" });
  });

  it("คำสั่งซื้อที่ยังไม่อนุมัติ → notVerified", async () => {
    expect(
      await updateOrderShipping(db, {
        adminId,
        adminName: "เจ้าหน้าที่พัสดุ",
        orderId: pendingShippingId,
        shipped: true,
        trackingNumber: "EF111111111TH",
      }),
    ).toEqual({ ok: false, error: "notVerified" });
  });

  it("ไม่พบคำสั่งซื้อ → notFound", async () => {
    expect(
      await updateOrderShipping(db, {
        adminId,
        adminName: "เจ้าหน้าที่พัสดุ",
        orderId: randomUUID(),
        shipped: true,
        trackingNumber: "EF111111111TH",
      }),
    ).toEqual({ ok: false, error: "notFound" });
  });
});
