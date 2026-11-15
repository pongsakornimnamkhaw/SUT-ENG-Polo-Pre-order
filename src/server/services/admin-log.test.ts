import { randomUUID } from "node:crypto";
import { eq } from "drizzle-orm";
import { beforeAll, describe, expect, it } from "vitest";
import type { Database } from "@/server/db";
import { adminLogs } from "@/server/db/schema";
import { writeAdminLog } from "@/server/services/admin-log";
import { createTestDb, findOrder, seedAdmin, seedSampleOrders } from "../../../test/helpers/test-db";

let db: Database;
let adminId: string;

beforeAll(async () => {
  db = await createTestDb();
  await seedSampleOrders(db);
  adminId = await seedAdmin(db);
}, 30_000);

describe("writeAdminLog", () => {
  it("บันทึกว่าแอดมินคนไหนทำอะไรกับคำสั่งซื้อไหน พร้อมเวลา", async () => {
    const order = await findOrder(db, "ENG-000002");
    await writeAdminLog(db, {
      adminId,
      adminName: "เจ้าหน้าที่ทดสอบ",
      action: "order_status_changed",
      orderId: order.id,
      details: { orderNumber: "ENG-000002", from: "pending", to: "verified" },
    });

    const rows = await db.select().from(adminLogs).where(eq(adminLogs.orderId, order.id));
    expect(rows).toHaveLength(1);
    expect(rows[0]).toMatchObject({
      adminId,
      adminName: "เจ้าหน้าที่ทดสอบ",
      action: "order_status_changed",
      orderId: order.id,
      details: { orderNumber: "ENG-000002", from: "pending", to: "verified" },
    });
    expect(rows[0].id).toMatch(/^[0-9a-f-]{36}$/);
    expect(rows[0].createdAt).toBeInstanceOf(Date);
  });

  it("ไม่ระบุคำสั่งซื้อและรายละเอียด → order_id เป็น null, details เป็น {}", async () => {
    const before = await db.select().from(adminLogs);
    await writeAdminLog(db, { adminId, adminName: "เจ้าหน้าที่ทดสอบ", action: "order_status_changed" });

    const after = await db.select().from(adminLogs);
    const added = after.filter((row) => !before.some((b) => b.id === row.id));
    expect(added).toHaveLength(1);
    expect(added[0].orderId).toBeNull();
    expect(added[0].details).toEqual({});
  });

  it("adminId ที่ไม่มีอยู่ในตาราง users → บันทึกไม่ได้ (foreign key)", async () => {
    await expect(
      writeAdminLog(db, { adminId: randomUUID(), adminName: "เจ้าหน้าที่ทดสอบ", action: "order_status_changed" })
    ).rejects.toThrow();
  });
});
