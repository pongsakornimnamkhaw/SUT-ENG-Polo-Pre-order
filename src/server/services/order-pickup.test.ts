import { randomUUID } from "node:crypto";
import { eq } from "drizzle-orm";
import { beforeAll, describe, expect, it } from "vitest";
import type { Database } from "@/server/db";
import { adminLogs, orders } from "@/server/db/schema";
import { updateOrderPickup } from "@/server/services/order-pickup";
import {
  createTestDb,
  findOrder,
  seedAdmin,
  seedSampleOrders,
  seedShippingOrder,
} from "../../../test/helpers/test-db";

let db: Database;
let adminId: string;

beforeAll(async () => {
  db = await createTestDb();
  await seedSampleOrders(db);
  adminId = await seedAdmin(db);
}, 30_000);

function logsOf(orderId: string) {
  return db.select().from(adminLogs).where(eq(adminLogs.orderId, orderId));
}

describe("updateOrderPickup", () => {
  it("กดรับเสื้อสำหรับคำสั่งซื้อที่อนุมัติแล้ว → บันทึก pickedUpAt, pickedUpBy และเขียนประวัติ", async () => {
    const order = await findOrder(db, "ENG-000001"); // verified

    const result = await updateOrderPickup(db, {
      adminId,
      adminName: "เจ้าหน้าที่หน้างาน",
      orderId: order.id,
      pickedUp: true,
    });

    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.pickedUpAt).toBeInstanceOf(Date);

    const [after] = await db
      .select({ pickedUpAt: orders.pickedUpAt, pickedUpBy: orders.pickedUpBy })
      .from(orders)
      .where(eq(orders.id, order.id));
    expect(after.pickedUpAt).toBeInstanceOf(Date);
    expect(after.pickedUpBy).toBe(adminId);

    const logs = await logsOf(order.id);
    expect(logs).toHaveLength(1);
    expect(logs[0]).toMatchObject({
      adminId,
      adminName: "เจ้าหน้าที่หน้างาน",
      action: "order_picked_up",
      orderId: order.id,
      details: { orderNumber: "ENG-000001", pickedUp: true },
    });
  });

  it("กดรับเสื้อซ้ำเมื่อรับไปแล้ว → ok: true โดยไม่สร้างประวัติซ้ำ", async () => {
    const order = await findOrder(db, "ENG-000001");

    const result = await updateOrderPickup(db, {
      adminId,
      adminName: "เจ้าหน้าที่หน้างาน",
      orderId: order.id,
      pickedUp: true,
    });

    expect(result.ok).toBe(true);
    expect(await logsOf(order.id)).toHaveLength(1);
  });

  it("ยกเลิกการรับเสื้อ (pickedUp: false) → ล้าง pickedUpAt/pickedUpBy เป็น null และเขียนประวัติ", async () => {
    const order = await findOrder(db, "ENG-000001");

    const result = await updateOrderPickup(db, {
      adminId,
      adminName: "เจ้าหน้าที่หน้างาน",
      orderId: order.id,
      pickedUp: false,
    });

    expect(result).toEqual({ ok: true, pickedUpAt: null });

    const [after] = await db
      .select({ pickedUpAt: orders.pickedUpAt, pickedUpBy: orders.pickedUpBy })
      .from(orders)
      .where(eq(orders.id, order.id));
    expect(after).toEqual({ pickedUpAt: null, pickedUpBy: null });

    const logs = await logsOf(order.id);
    expect(logs).toHaveLength(2);
    expect(logs[1]).toMatchObject({
      adminId,
      adminName: "เจ้าหน้าที่หน้างาน",
      action: "order_picked_up",
      orderId: order.id,
      details: { orderNumber: "ENG-000001", pickedUp: false },
    });
  });

  it("คำสั่งซื้อที่ยังรอตรวจสอบหรือถูกปฏิเสธ → notVerified และไม่บันทึกการรับเสื้อ", async () => {
    const pendingOrder = await findOrder(db, "ENG-000002"); // pending
    const rejectedOrder = await findOrder(db, "ENG-000003"); // rejected

    expect(
      await updateOrderPickup(db, {
        adminId,
        adminName: "เจ้าหน้าที่หน้างาน",
        orderId: pendingOrder.id,
        pickedUp: true,
      })
    ).toEqual({ ok: false, error: "notVerified" });

    expect(
      await updateOrderPickup(db, {
        adminId,
        adminName: "เจ้าหน้าที่หน้างาน",
        orderId: rejectedOrder.id,
        pickedUp: true,
      })
    ).toEqual({ ok: false, error: "notVerified" });
  });

  it("คำสั่งซื้อแบบจัดส่งพัสดุ → notPickupOrder", async () => {
    const shippingOrderId = await seedShippingOrder(db, {
      orderNumber: "ENG-000050",
      status: "verified",
    });
    expect(
      await updateOrderPickup(db, {
        adminId,
        adminName: "เจ้าหน้าที่หน้างาน",
        orderId: shippingOrderId,
        pickedUp: true,
      })
    ).toEqual({ ok: false, error: "notPickupOrder" });
  });

  it("ไม่พบคำสั่งซื้อ → notFound", async () => {
    expect(
      await updateOrderPickup(db, {
        adminId,
        adminName: "เจ้าหน้าที่หน้างาน",
        orderId: randomUUID(),
        pickedUp: true,
      })
    ).toEqual({ ok: false, error: "notFound" });
  });
});

