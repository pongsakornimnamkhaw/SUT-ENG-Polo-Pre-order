import { beforeAll, describe, expect, it } from "vitest";
import type { Database } from "@/server/db";
import { fetchOrdersForExport } from "@/server/services/order-export";
import { createTestDb, seedSampleOrders, seedShippingOrder } from "../../../test/helpers/test-db";

let db: Database;

beforeAll(async () => {
  db = await createTestDb();
  await seedSampleOrders(db);
}, 30_000);

describe("fetchOrdersForExport", () => {
  it("ดึงทุกคำสั่งซื้อ เรียงตามเลขคำสั่งซื้อ พร้อมข้อมูลนักศึกษา", async () => {
    const rows = await fetchOrdersForExport(db);
    expect(rows.map((r) => r.orderNumber)).toEqual(["ENG-000001", "ENG-000002", "ENG-000003"]);
    expect(rows[0]).toMatchObject({
      createdAt: new Date("2026-11-06T13:00:00Z"),
      studentId: "B6512345",
      fullName: "สมชาย ใจดี",
      email: "somchai@example.com",
      phone: "0812345678",
      size: "M",
      quantity: 1,
      unitPrice: 350,
      totalAmount: 350,
      status: "verified",
    });
    expect(rows[1].phone).toBeNull();
  });

  it("ใช้สลิปล่าสุด และแปลงยอดเงินเป็นตัวเลข", async () => {
    const rows = await fetchOrdersForExport(db);
    expect(rows[0].slip).toEqual({
      transferredAt: new Date("2026-11-07T07:32:00Z"),
      amount: 350,
      bankCode: "kbank",
    });
    expect(rows[1].slip?.amount).toBe(650);
  });

  it("ไม่มีสลิป → slip เป็น null", async () => {
    const rows = await fetchOrdersForExport(db);
    expect(rows[2].slip).toBeNull();
  });

  it("กรองตามสถานะได้", async () => {
    const rows = await fetchOrdersForExport(db, "pending");
    expect(rows.map((r) => r.orderNumber)).toEqual(["ENG-000002"]);
  });

  it("ฐานข้อมูลว่าง → อาร์เรย์ว่าง", async () => {
    const empty = await createTestDb();
    expect(await fetchOrdersForExport(empty)).toEqual([]);
  }, 30_000);

  it("คืนข้อมูลจัดส่งพัสดุครบถ้วนสำหรับคำสั่งซื้อแบบจัดส่ง", async () => {
    await seedShippingOrder(db, {
      orderNumber: "ENG-000010",
      trackingNumber: "EF123456789TH",
      shippedAt: new Date("2026-11-08T09:00:00Z"),
    });
    const rows = await fetchOrdersForExport(db);
    const shippingRow = rows.find((r) => r.orderNumber === "ENG-000010");
    expect(shippingRow).toMatchObject({
      deliveryMethod: "shipping",
      shippingFee: 50,
      recipientName: "สมชาย ใจดี",
      recipientPhone: "0812345678",
      shippingPostalCode: "30000",
      trackingNumber: "EF123456789TH",
      shippedAt: new Date("2026-11-08T09:00:00Z"),
    });
  });
});
