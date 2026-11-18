import { eq } from "drizzle-orm";
import { beforeAll, describe, expect, it } from "vitest";
import type { Database } from "@/server/db";
import { adminLogs, orders, users } from "@/server/db/schema";
import { cancelOwnOrder } from "@/server/services/order-cancel";
import { getOrderWindow, setOrderWindow } from "@/server/services/order-window";
import { changeOrderStatus } from "@/server/services/order-status";
import { createTestDb, findOrder, seedAdmin, seedSampleOrders } from "../../../test/helpers/test-db";

let db: Database;

beforeAll(async () => {
  db = await createTestDb();
  await seedSampleOrders(db);
}, 30_000);

async function ownerOf(orderNumber: string) {
  const [row] = await db.select({ userId: orders.userId }).from(orders).where(eq(orders.orderNumber, orderNumber));
  return row.userId;
}

describe("cancelOwnOrder", () => {
  it("เจ้าของยกเลิกคำสั่งซื้อที่รอตรวจสอบ → สถานะ cancelled และบันทึกเวลา", async () => {
    const order = await findOrder(db, "ENG-000002"); // pending
    const result = await cancelOwnOrder(db, { userId: await ownerOf("ENG-000002"), orderId: order.id });
    expect(result).toEqual({ ok: true });
    const [row] = await db.select().from(orders).where(eq(orders.id, order.id));
    expect(row.status).toBe("cancelled");
    expect(row.cancelledAt).toBeInstanceOf(Date);
  });

  it("แอดมินอนุมัติ/ปฏิเสธคำสั่งซื้อที่ยกเลิกแล้วไม่ได้", async () => {
    const adminId = await seedAdmin(db);
    const order = await findOrder(db, "ENG-000002");
    const result = await changeOrderStatus(db, { adminId, adminName: "เจ้าหน้าที่", orderId: order.id, status: "verified" });
    expect(result).toEqual({ ok: false, error: "cancelled" });
  });

  it("คำสั่งซื้อที่อนุมัติแล้ว → ยกเลิกไม่ได้", async () => {
    const order = await findOrder(db, "ENG-000001"); // verified
    const result = await cancelOwnOrder(db, { userId: await ownerOf("ENG-000001"), orderId: order.id });
    expect(result).toEqual({ ok: false, error: "notCancellable" });
  });

  it("คนอื่นที่ไม่ใช่เจ้าของ → notFound", async () => {
    const order = await findOrder(db, "ENG-000003");
    const result = await cancelOwnOrder(db, { userId: await ownerOf("ENG-000002"), orderId: order.id });
    expect(result).toEqual({ ok: false, error: "notFound" });
  });
});

describe("order-window service", () => {
  it("ยังไม่เคยตั้ง → เปิดตลอด / ตั้งแล้วอ่านกลับได้และบันทึกประวัติ", async () => {
    expect(await getOrderWindow(db)).toEqual({ opensAt: null, closesAt: null });

    const [actor] = await db
      .insert(users)
      .values({ email: "super@sut.ac.th", fullName: "หัวหน้าฝ่าย", role: "admin", isSuperAdmin: true })
      .returning({ id: users.id, fullName: users.fullName });
    const closesAt = new Date("2026-12-01T10:00:00Z");
    expect(await setOrderWindow(db, { actor, opensAt: null, closesAt })).toEqual({ ok: true });
    expect(await getOrderWindow(db)).toEqual({ opensAt: null, closesAt: closesAt.toISOString() });

    const logs = await db.select().from(adminLogs).where(eq(adminLogs.action, "order_window_changed"));
    expect(logs).toHaveLength(1);
    expect(logs[0].details).toMatchObject({ opensAt: null, closesAt: closesAt.toISOString() });

    // ตั้งค่าเดิมซ้ำ → ไม่บันทึกประวัติซ้ำ
    await setOrderWindow(db, { actor, opensAt: null, closesAt });
    expect(await db.select().from(adminLogs).where(eq(adminLogs.action, "order_window_changed"))).toHaveLength(1);
  });

  it("วันปิดก่อนวันเปิด → closeBeforeOpen", async () => {
    const [actor] = await db.select({ id: users.id, fullName: users.fullName }).from(users).where(eq(users.email, "super@sut.ac.th"));
    const result = await setOrderWindow(db, {
      actor,
      opensAt: new Date("2026-12-02T00:00:00Z"),
      closesAt: new Date("2026-12-01T00:00:00Z"),
    });
    expect(result).toEqual({ ok: false, error: "closeBeforeOpen" });
  });
});
