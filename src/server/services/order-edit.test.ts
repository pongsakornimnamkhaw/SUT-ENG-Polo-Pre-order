import { eq } from "drizzle-orm";
import { beforeAll, describe, expect, it } from "vitest";
import type { Database } from "@/server/db";
import { adminLogs, orders, users } from "@/server/db/schema";
import { editOrder, type EditOrderInput } from "@/server/services/order-edit";
import {
  createTestDb,
  findOrder,
  seedSampleOrders,
  seedShippingOrder,
} from "../../../test/helpers/test-db";

let db: Database;
let actor: { id: string; fullName: string };

beforeAll(async () => {
  db = await createTestDb();
  await seedSampleOrders(db);
  const [superAdmin] = await db
    .insert(users)
    .values({ email: "super@sut.ac.th", fullName: "หัวหน้าฝ่าย", role: "admin", isSuperAdmin: true })
    .returning({ id: users.id, fullName: users.fullName });
  actor = superAdmin;
}, 30_000);

/** ค่าปัจจุบันของคำสั่งซื้อ เป็นจุดเริ่มต้นของ input (แก้แค่ฟิลด์ที่อยากเปลี่ยน) */
async function baseInput(orderNumber: string): Promise<EditOrderInput> {
  const o = await findOrder(db, orderNumber);
  const [row] = await db.select().from(orders).where(eq(orders.id, o.id));
  return {
    actor,
    orderId: row.id,
    size: row.size,
    quantity: row.quantity,
    status: row.status,
    rejectionReason: row.rejectionReason,
    pickedUp: row.pickedUpAt !== null,
    note: "ทดสอบ",
  };
}

describe("editOrder", () => {
  it("เปลี่ยนไซซ์และจำนวน → ยอดรวมคำนวณใหม่ และบันทึกค่าก่อน/หลังพร้อมหมายเหตุ", async () => {
    const input = await baseInput("ENG-000002"); // S×2 pending 700
    const result = await editOrder(db, { ...input, size: "M", quantity: 3, note: "  นักศึกษาแจ้งเปลี่ยนไซซ์  " });
    expect(result).toEqual({ ok: true, changed: true });

    const [after] = await db.select().from(orders).where(eq(orders.id, input.orderId));
    expect(after).toMatchObject({ size: "M", quantity: 3, totalAmount: 1050 });

    const [log] = await db.select().from(adminLogs).where(eq(adminLogs.orderId, input.orderId));
    expect(log).toMatchObject({
      adminId: actor.id,
      action: "order_edited",
      details: {
        orderNumber: "ENG-000002",
        note: "นักศึกษาแจ้งเปลี่ยนไซซ์",
        changes: {
          size: { from: "S", to: "M" },
          quantity: { from: 2, to: 3 },
          totalAmount: { from: 700, to: 1050 },
        },
      },
    });
  });

  it("ไม่มีอะไรเปลี่ยน → changed: false และไม่บันทึกประวัติ", async () => {
    const input = await baseInput("ENG-000003");
    expect(await editOrder(db, input)).toEqual({ ok: true, changed: false });
    expect(await db.select().from(adminLogs).where(eq(adminLogs.orderId, input.orderId))).toHaveLength(0);
  });

  it("บันทึกรับเสื้อ → pickedUpBy เป็น super admin / เปลี่ยนสถานะจาก verified → ล้างการรับเสื้อ", async () => {
    const input = await baseInput("ENG-000001"); // verified
    expect((await editOrder(db, { ...input, pickedUp: true })).ok).toBe(true);
    let [row] = await db.select().from(orders).where(eq(orders.id, input.orderId));
    expect(row.pickedUpAt).toBeInstanceOf(Date);
    expect(row.pickedUpBy).toBe(actor.id);

    expect(
      (await editOrder(db, { ...input, status: "rejected", rejectionReason: "ยอดไม่ตรง", pickedUp: false })).ok
    ).toBe(true);
    [row] = await db.select().from(orders).where(eq(orders.id, input.orderId));
    expect(row).toMatchObject({ status: "rejected", rejectionReason: "ยอดไม่ตรง", pickedUpAt: null, pickedUpBy: null });
  });

  it.each([
    [{ quantity: 11 }, "invalidQuantity"],
    [{ status: "rejected" as const, rejectionReason: " " }, "reasonRequired"],
    [{ status: "pending" as const, pickedUp: true }, "pickupNeedsVerified"],
    [{ note: "   " }, "noteRequired"],
  ])("ข้อมูลไม่ถูกต้อง %o → %s", async (patch, error) => {
    // ENG-000002 สถานะ pending (เปลี่ยนเป็น rejected ต้องมีเหตุผล)
    const input = await baseInput("ENG-000002");
    expect(await editOrder(db, { ...input, ...patch })).toEqual({ ok: false, error });
  });

  it("แก้ไขจำนวนบนคำสั่งซื้อจัดส่งพัสดุ → คำนวณยอดรวมโดยรักษา shippingFee ไว้ และล้างข้อมูลจัดส่งหากเปลี่ยนออกจาก verified", async () => {
    const id = await seedShippingOrder(db, {
      orderNumber: "ENG-000077",
      unitPrice: 250,
      quantity: 2,
      shippingFee: 50,
      totalAmount: 550,
      status: "verified",
      shippedAt: new Date("2026-11-08T05:00:00Z"),
      trackingNumber: "EF000000001TH",
    });
    const input = await baseInput("ENG-000077");
    const res = await editOrder(db, {
      ...input,
      quantity: 3,
      status: "pending",
      note: "ปรับจำนวนและคืนสถานะตรวจสอบ",
    });
    expect(res).toEqual({ ok: true, changed: true });

    const [after] = await db.select().from(orders).where(eq(orders.id, id));
    expect(after).toMatchObject({
      quantity: 3,
      shippingFee: 50,
      totalAmount: 250 * 3 + 50,
      status: "pending",
      shippedAt: null,
      shippedBy: null,
      trackingNumber: null,
    });
  });
});
