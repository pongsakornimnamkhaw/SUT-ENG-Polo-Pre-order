import { desc, eq, sql } from "drizzle-orm";
import { beforeAll, describe, expect, it, vi } from "vitest";
import type { Database } from "@/server/db";
import * as schema from "@/server/db/schema";
import { requireUser } from "@/server/auth/session";
import {
  submitOrderWithSlip,
  updateOrderShippingAddress,
  updateOrderSlip,
} from "@/server/actions/slips";
import { changeOrderStatus } from "@/server/services/order-status";
import { formatOrderNumber } from "@/lib/product";
import { SHIPPING_FEE, UNIT_PRICE } from "@/lib/pricing";
import {
  createTestDb,
  findOrder,
  seedAdmin,
  seedSampleOrders,
  seedShippingOrder,
} from "../../../test/helpers/test-db";

vi.mock("@/server/auth/session", () => ({ requireUser: vi.fn(), requireAdmin: vi.fn() }));

const testDb = vi.hoisted(() => ({ current: undefined as Database | undefined }));
vi.mock("@/server/db", () => ({ getDb: async () => testDb.current, schema }));

describe("updateOrderSlip", () => {
  let kamonId: string;
  let somchaiId: string;
  let adminId: string;

  beforeAll(async () => {
    testDb.current = await createTestDb();
    await seedSampleOrders(testDb.current);
    adminId = await seedAdmin(testDb.current);

    const users = await testDb.current.select().from(schema.users);
    kamonId = users.find((u) => u.studentId === "B6609871")!.id; // เจ้าของ ENG-000002 (pending)
    somchaiId = users.find((u) => u.studentId === "B6512345")!.id; // เจ้าของ ENG-000001 (verified)
  }, 30_000);

  function loginAs(id: string) {
    vi.mocked(requireUser).mockResolvedValue({
      id,
      fullName: "ผู้ใช้ทดสอบ",
      email: "user@example.com",
      studentId: "B6609871",
      role: "student",
      adminScope: null,
      isSuperAdmin: false,
      mustChangePassword: false,
      emailVerified: true,
    });
  }

  function makeForm(overrides: Record<string, string | File> = {}) {
    const form = new FormData();
    form.set("orderNumber", "ENG-000002");
    form.set("transferDate", "2026-11-08");
    form.set("transferTime", "15:20");
    form.set("amount", "700.00");
    form.set("bank", "scb");
    for (const [k, v] of Object.entries(overrides)) {
      form.set(k, v);
    }
    return form;
  }

  it("แก้ไขข้อมูลการโอนตอน pending โดยไม่เปลี่ยนรูป → เพิ่มแถวใหม่ใน slips และคัดลอกไฟล์เดิม", async () => {
    loginAs(kamonId);
    const order = await findOrder(testDb.current!, "ENG-000002"); // pending, เดิมมี 1 สลิป (650 บาท bbl)
    const [oldSlip] = await testDb.current!
      .select()
      .from(schema.slips)
      .where(eq(schema.slips.orderId, order.id))
      .orderBy(desc(schema.slips.createdAt));

    const result = await updateOrderSlip(makeForm());
    expect(result).toEqual({ ok: true });

    const allSlips = await testDb.current!
      .select()
      .from(schema.slips)
      .where(eq(schema.slips.orderId, order.id))
      .orderBy(desc(schema.slips.createdAt), desc(schema.slips.id));

    expect(allSlips).toHaveLength(2);
    expect(allSlips[0].id).not.toBe(oldSlip.id);
    expect(allSlips[0].amount).toBe("700.00");
    expect(allSlips[0].bankCode).toBe("scb");
    expect(allSlips[0].fileName).toBe(oldSlip.fileName);
    expect(Buffer.from(allSlips[0].fileData)).toEqual(Buffer.from(oldSlip.fileData));

    // กันกดอนุมัติชนกัน: ถ้าแอดมินส่ง oldSlip.id มาจะถูกปฏิเสธด้วย slipChanged
    const staleApprove = await changeOrderStatus(testDb.current!, {
      adminId,
      adminName: "เจ้าหน้าที่ทดสอบ",
      orderId: order.id,
      status: "verified",
      expectedSlipId: oldSlip.id,
    });
    expect(staleApprove).toEqual({ ok: false, error: "slipChanged" });
    expect((await findOrder(testDb.current!, "ENG-000002")).status).toBe("pending");
  });

  it("แก้ไขพร้อมแนบไฟล์สลิปใหม่ตอน pending → บันทึกไฟล์ใหม่ลงแถวใหม่", async () => {
    loginAs(kamonId);
    const order = await findOrder(testDb.current!, "ENG-000002");
    // ไฟล์ PNG จริง (ขึ้นต้นด้วยลายเซ็นของ PNG)
    const pngBytes = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 9, 8, 7, 6];
    const newFile = new File([new Uint8Array(pngBytes)], "updated-slip.png", { type: "image/png" });

    const result = await updateOrderSlip(makeForm({ slip: newFile, bank: "kbank" }));
    expect(result).toEqual({ ok: true });

    const [latest] = await testDb.current!
      .select()
      .from(schema.slips)
      .where(eq(schema.slips.orderId, order.id))
      .orderBy(desc(schema.slips.createdAt), desc(schema.slips.id))
      .limit(1);

    expect(latest.fileName).toBe("updated-slip.png");
    expect(latest.bankCode).toBe("kbank");
    expect(Buffer.from(latest.fileData)).toEqual(Buffer.from(pngBytes));
  });

  it("ไฟล์ปลอม (ตั้งชื่อ .png แต่เนื้อไฟล์ไม่ใช่รูป) → invalidFile", async () => {
    loginAs(kamonId);
    const fake = new File([new TextEncoder().encode("<script>alert(1)</script>")], "slip.png", { type: "image/png" });
    const result = await updateOrderSlip(makeForm({ slip: fake }));
    expect(result).toEqual({ ok: false, error: "invalidFile" });
  });

  it("คำสั่งซื้อที่ verified แล้ว → คืน alreadyVerified และไม่แก้ไข", async () => {
    loginAs(somchaiId);
    const result = await updateOrderSlip(makeForm({ orderNumber: "ENG-000001", amount: "350.00" }));
    expect(result).toEqual({ ok: false, error: "alreadyVerified" });
  });

  it("ผู้ใช้คนอื่นที่ไม่ใช่เจ้าของคำสั่งซื้อ → คืน orderNotFound", async () => {
    loginAs(somchaiId);
    const result = await updateOrderSlip(makeForm({ orderNumber: "ENG-000002" }));
    expect(result).toEqual({ ok: false, error: "orderNotFound" });
  });
});

describe("submitOrderWithSlip & updateOrderShippingAddress (shipping)", () => {
  let somchaiId: string;
  let kamonId: string;

  beforeAll(async () => {
    testDb.current = await createTestDb();
    await seedSampleOrders(testDb.current);
    // seedSampleOrders แทรก ENG-000001..000003 โดยตรง จึงตั้ง sequence ไว้ที่ 100 เพื่อไม่ให้เลขชน
    await testDb.current.execute(sql`select setval('order_number_seq', 100)`);
    const users = await testDb.current.select().from(schema.users);
    somchaiId = users.find((u) => u.studentId === "B6512345")!.id;
    kamonId = users.find((u) => u.studentId === "B6609871")!.id;
  }, 30_000);

  function loginAs(id: string) {
    vi.mocked(requireUser).mockResolvedValue({
      id,
      fullName: "สมชาย ใจดี",
      email: "somchai@example.com",
      studentId: "B6512345",
      phone: "0812345678",
      role: "student",
      adminScope: null,
      isSuperAdmin: false,
      mustChangePassword: false,
      emailVerified: true,
    });
  }

  function makePngFile(name = "slip.png") {
    const pngBytes = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 1, 2, 3, 4];
    return new File([new Uint8Array(pngBytes)], name, { type: "image/png" });
  }

  async function reserveNextOrderNumber() {
    const res = await testDb.current!.execute(sql`select nextval('order_number_seq') as n`);
    return formatOrderNumber((res.rows[0] as { n: string | number }).n);
  }

  it("submitOrderWithSlip: สร้างคำสั่งซื้อจัดส่งพัสดุใหม่ → คำนวณ shippingFee และ totalAmount ฝั่งเซิร์ฟเวอร์", async () => {
    loginAs(somchaiId);
    const orderNumber = await reserveNextOrderNumber();
    const form = new FormData();
    form.set("orderNumber", orderNumber);
    form.set("size", "L");
    form.set("quantity", "2");
    form.set("deliveryMethod", "shipping");
    form.set("recipientName", "สมชาย ใจดี");
    form.set("recipientPhone", "081-234-5678");
    form.set("shippingAddress", "111 ถ.มหาวิทยาลัย ต.สุรนารี");
    form.set("shippingPostalCode", "30000");
    form.set("transferDate", "2026-11-08");
    form.set("transferTime", "14:00");
    form.set("amount", String(UNIT_PRICE * 2 + SHIPPING_FEE));
    form.set("bank", "kbank");
    form.set("slip", makePngFile());

    const result = await submitOrderWithSlip(form);
    expect(result).toEqual({ ok: true });

    const [created] = await testDb.current!
      .select()
      .from(schema.orders)
      .where(eq(schema.orders.orderNumber, orderNumber));
    expect(created).toMatchObject({
      size: "L",
      quantity: 2,
      unitPrice: UNIT_PRICE,
      deliveryMethod: "shipping",
      shippingFee: SHIPPING_FEE,
      totalAmount: UNIT_PRICE * 2 + SHIPPING_FEE,
      recipientName: "สมชาย ใจดี",
      recipientPhone: "0812345678",
      shippingAddress: "111 ถ.มหาวิทยาลัย ต.สุรนารี",
      shippingPostalCode: "30000",
      status: "pending",
    });
  });

  it("submitOrderWithSlip: ข้อมูลที่อยู่ไม่ครบเมื่อเลือกจัดส่ง → invalidShipping", async () => {
    loginAs(somchaiId);
    const orderNumber = await reserveNextOrderNumber();
    const form = new FormData();
    form.set("orderNumber", orderNumber);
    form.set("size", "M");
    form.set("quantity", "1");
    form.set("deliveryMethod", "shipping");
    form.set("recipientName", "");
    form.set("recipientPhone", "123");
    form.set("shippingAddress", "สั้น");
    form.set("shippingPostalCode", "300");
    form.set("transferDate", "2026-11-08");
    form.set("transferTime", "14:00");
    form.set("amount", String(UNIT_PRICE + SHIPPING_FEE));
    form.set("bank", "kbank");
    form.set("slip", makePngFile());

    expect(await submitOrderWithSlip(form)).toEqual({ ok: false, error: "invalidShipping" });
  });

  it("updateOrderShippingAddress: แก้ไขที่อยู่ได้แม้ verified แต่ห้ามแก้เมื่อจัดส่งแล้วหรือถูกยกเลิก", async () => {
    loginAs(somchaiId);
    const verifiedShippingId = await seedShippingOrder(testDb.current!, {
      orderNumber: "ENG-000103",
      userId: somchaiId,
      status: "verified",
      shippedAt: null,
    });

    const fd = new FormData();
    fd.set("orderNumber", "ENG-000103");
    fd.set("recipientName", "ผู้รับใหม่");
    fd.set("recipientPhone", "0899998888");
    fd.set("shippingAddress", "222 ถ.มิตรภาพ ต.ในเมือง จ.นครราชสีมา");
    fd.set("shippingPostalCode", "30000");

    expect(await updateOrderShippingAddress(fd)).toEqual({ ok: true });

    const [updated] = await testDb.current!
      .select()
      .from(schema.orders)
      .where(eq(schema.orders.id, verifiedShippingId));
    expect(updated).toMatchObject({
      recipientName: "ผู้รับใหม่",
      recipientPhone: "0899998888",
      shippingAddress: "222 ถ.มิตรภาพ ต.ในเมือง จ.นครราชสีมา",
      shippingPostalCode: "30000",
    });

    // เมื่อจัดส่งแล้ว → alreadyShipped
    await testDb.current!
      .update(schema.orders)
      .set({ shippedAt: new Date(), trackingNumber: "EF111111111TH" })
      .where(eq(schema.orders.id, verifiedShippingId));
    expect(await updateOrderShippingAddress(fd)).toEqual({ ok: false, error: "alreadyShipped" });

    // คำสั่งซื้อแบบรับเอง → notShippingOrder
    const pickupFd = new FormData();
    pickupFd.set("orderNumber", "ENG-000001");
    pickupFd.set("recipientName", "สมชาย");
    pickupFd.set("recipientPhone", "0812345678");
    pickupFd.set("shippingAddress", "111 ถ.มหาวิทยาลัย");
    pickupFd.set("shippingPostalCode", "30000");
    expect(await updateOrderShippingAddress(pickupFd)).toEqual({
      ok: false,
      error: "notShippingOrder",
    });

    // ผู้ใช้คนอื่น → orderNotFound
    loginAs(kamonId);
    expect(await updateOrderShippingAddress(fd)).toEqual({ ok: false, error: "orderNotFound" });
  });
});
