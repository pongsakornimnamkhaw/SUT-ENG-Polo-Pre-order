import { randomUUID } from "node:crypto";
import { eq } from "drizzle-orm";
import { beforeAll, describe, expect, it } from "vitest";
import type { Database } from "@/server/db";
import { adminLogs, orders } from "@/server/db/schema";
import { changeOrderStatus } from "@/server/services/order-status";
import { createTestDb, findOrder, seedAdmin, seedSampleOrders } from "../../../test/helpers/test-db";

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

describe("changeOrderStatus", () => {
  it("รอตรวจสอบ → อนุมัติ: เปลี่ยนสถานะ และบันทึกประวัติว่าใครเปลี่ยนจากอะไรเป็นอะไร", async () => {
    const order = await findOrder(db, "ENG-000002"); // pending
    const [before] = await db
      .select({ updatedAt: orders.updatedAt })
      .from(orders)
      .where(eq(orders.id, order.id));

    const result = await changeOrderStatus(db, { adminId, adminName: "เจ้าหน้าที่ทดสอบ", orderId: order.id, status: "verified" });

    expect(result).toEqual({ ok: true });
    const [after] = await db
      .select({ status: orders.status, updatedAt: orders.updatedAt })
      .from(orders)
      .where(eq(orders.id, order.id));
    expect(after.status).toBe("verified");
    expect(after.updatedAt.getTime()).toBeGreaterThanOrEqual(before.updatedAt.getTime());

    const logs = await logsOf(order.id);
    expect(logs).toHaveLength(1);
    expect(logs[0]).toMatchObject({
      adminId,
      adminName: "เจ้าหน้าที่ทดสอบ",
      action: "order_status_changed",
      orderId: order.id,
      details: { orderNumber: "ENG-000002", from: "pending", to: "verified" },
    });
  });

  it("สถานะเท่าเดิม (อนุมัติซ้ำ) → ok แต่ไม่บันทึกประวัติ", async () => {
    const order = await findOrder(db, "ENG-000001"); // verified อยู่แล้ว

    const result = await changeOrderStatus(db, { adminId, adminName: "เจ้าหน้าที่ทดสอบ", orderId: order.id, status: "verified" });

    expect(result).toEqual({ ok: true });
    expect((await findOrder(db, "ENG-000001")).status).toBe("verified");
    expect(await logsOf(order.id)).toHaveLength(0);
  });

  it("ไม่พบคำสั่งซื้อ → ok: false และไม่บันทึกประวัติ", async () => {
    const before = await db.select().from(adminLogs);

    const result = await changeOrderStatus(db, { adminId, adminName: "เจ้าหน้าที่ทดสอบ", orderId: randomUUID(), status: "rejected" });

    expect(result).toEqual({ ok: false });
    expect(await db.select().from(adminLogs)).toHaveLength(before.length);
  });

  it("บันทึกประวัติไม่สำเร็จ → throw และสถานะคำสั่งซื้อไม่เปลี่ยน", async () => {
    const order = await findOrder(db, "ENG-000003"); // rejected

    // adminId ที่ไม่มีในตาราง users → insert ลง admin_logs ไม่ผ่าน foreign key
    await expect(
      changeOrderStatus(db, { adminId: randomUUID(), adminName: "เจ้าหน้าที่ทดสอบ", orderId: order.id, status: "verified" })
    ).rejects.toThrow();

    expect((await findOrder(db, "ENG-000003")).status).toBe("rejected");
    expect(await logsOf(order.id)).toHaveLength(0);
  });
});
