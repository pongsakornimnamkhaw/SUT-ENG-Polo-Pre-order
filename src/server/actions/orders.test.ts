import { eq } from "drizzle-orm";
import { afterEach, beforeAll, describe, expect, it, vi } from "vitest";
import type { Database } from "@/server/db";
import { adminLogs, orders } from "@/server/db/schema";
import { requireFinanceAdmin, requirePickupAdmin } from "@/server/auth/session";
import { MAX_REJECTION_REASON_LENGTH } from "@/lib/product";
import { SHIPPING_FEE, UNIT_PRICE } from "@/lib/pricing";
import {
  getPaymentQr,
  setOrderPickupStatus,
  setOrderShippingStatus,
  setOrderStatus,
} from "@/server/actions/orders";
import {
  createTestDb,
  findOrder,
  seedAdmin,
  seedSampleOrders,
  seedShippingOrder,
} from "../../../test/helpers/test-db";

// orders.ts มีฟังก์ชันที่ต้องล็อกอิน (ใช้ cookie ของ Next.js) จึงใช้ของปลอมแทนในเทสต์
vi.mock("@/server/auth/session", () => ({
  requireUser: vi.fn(),
  requireAdmin: vi.fn(),
  requireFinanceAdmin: vi.fn(),
  requirePickupAdmin: vi.fn(),
}));

// ให้ Server Action ใช้ฐานข้อมูลเทสต์แทนฐานข้อมูลจริง
const testDb = vi.hoisted(() => ({ current: undefined as Database | undefined }));
vi.mock("@/server/db", () => ({ getDb: async () => testDb.current }));

afterEach(() => {
  vi.unstubAllEnvs();
});

describe("getPaymentQr", () => {
  it("ตั้งค่า BILLER_ID + BILLER_REF1 พร้อม orderId → คืนยอดและรูป QR แบบ Bill Payment", async () => {
    vi.stubEnv("BILLER_ID", "099400028865430");
    vi.stubEnv("BILLER_REF1", "STATION1");
    vi.stubEnv("BILLER_REF2", "");
    vi.stubEnv("PROMPTPAY_ID", "");

    const result = await getPaymentQr({ size: "XL", quantity: 3, orderId: "ENG-000001" });
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.amount).toBe(UNIT_PRICE * 3);
    expect(result.qrDataUrl.startsWith("data:image/png;base64,")).toBe(true);

    const shippingResult = await getPaymentQr({
      size: "XL",
      quantity: 3,
      orderId: "ENG-000002",
      deliveryMethod: "shipping",
    });
    expect(shippingResult.ok).toBe(true);
    if (!shippingResult.ok) return;
    expect(shippingResult.amount).toBe(UNIT_PRICE * 3 + SHIPPING_FEE);
    expect(shippingResult.qrDataUrl.startsWith("data:image/png;base64,")).toBe(true);
  });

  it("ตั้งค่า BILLER_ID แต่ขาด BILLER_REF1 หรือ BILLER_ID ผิดรูปแบบ → notConfigured", async () => {
    vi.stubEnv("BILLER_ID", "099400028865430");
    vi.stubEnv("BILLER_REF1", "");
    expect(await getPaymentQr({ size: "M", quantity: 1, orderId: "ENG-000001" })).toEqual({
      ok: false,
      error: "notConfigured",
    });

    vi.stubEnv("BILLER_ID", "12345");
    vi.stubEnv("BILLER_REF1", "STATION1");
    expect(await getPaymentQr({ size: "M", quantity: 1, orderId: "ENG-000001" })).toEqual({
      ok: false,
      error: "notConfigured",
    });
  });

  it("ไม่มี BILLER_ID แต่ตั้ง PROMPTPAY_ID → คืนยอดที่คำนวณฝั่งเซิร์ฟเวอร์ และรูป QR", async () => {
    vi.stubEnv("BILLER_ID", "");
    vi.stubEnv("BILLER_REF1", "");
    vi.stubEnv("PROMPTPAY_ID", "0812345678");
    const result = await getPaymentQr({ size: "XL", quantity: 3 });
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.amount).toBe(UNIT_PRICE * 3);
    expect(result.qrDataUrl.startsWith("data:image/png;base64,")).toBe(true);
  });

  it("ไซซ์ผิด → invalidOrder", async () => {
    vi.stubEnv("BILLER_ID", "099400028865430");
    vi.stubEnv("BILLER_REF1", "STATION1");
    expect(await getPaymentQr({ size: "XXS", quantity: 1 })).toEqual({ ok: false, error: "invalidOrder" });
  });

  it("จำนวนผิด → invalidOrder", async () => {
    vi.stubEnv("BILLER_ID", "099400028865430");
    vi.stubEnv("BILLER_REF1", "STATION1");
    expect(await getPaymentQr({ size: "M", quantity: 0 })).toEqual({ ok: false, error: "invalidOrder" });
    expect(await getPaymentQr({ size: "M", quantity: 11 })).toEqual({ ok: false, error: "invalidOrder" });
  });

  it("ยังไม่ตั้งทั้ง BILLER_ID และ PROMPTPAY_ID → notConfigured", async () => {
    vi.stubEnv("BILLER_ID", "");
    vi.stubEnv("BILLER_REF1", "");
    vi.stubEnv("PROMPTPAY_ID", "");
    expect(await getPaymentQr({ size: "M", quantity: 1 })).toEqual({ ok: false, error: "notConfigured" });
  });

  it("PROMPTPAY_ID ผิดรูปแบบ → notConfigured", async () => {
    vi.stubEnv("BILLER_ID", "");
    vi.stubEnv("BILLER_REF1", "");
    vi.stubEnv("PROMPTPAY_ID", "12345");
    expect(await getPaymentQr({ size: "M", quantity: 1 })).toEqual({ ok: false, error: "notConfigured" });
  });
});

describe("setOrderStatus", () => {
  let adminId: string;

  beforeAll(async () => {
    testDb.current = await createTestDb();
    await seedSampleOrders(testDb.current);
    adminId = await seedAdmin(testDb.current);
  }, 30_000);

  function loginAs(id: string) {
    vi.mocked(requireFinanceAdmin).mockResolvedValue({
      id,
      fullName: "เจ้าหน้าที่ทดสอบ",
      email: "staff@example.com",
      studentId: null,
      role: "admin",
      adminScope: "finance",
      isSuperAdmin: false,
      mustChangePassword: false,
      emailVerified: true,
    });
    vi.mocked(requirePickupAdmin).mockResolvedValue({
      id,
      fullName: "เจ้าหน้าที่ทดสอบ",
      email: "staff@example.com",
      studentId: null,
      role: "admin",
      adminScope: "pickup",
      isSuperAdmin: false,
      mustChangePassword: false,
      emailVerified: true,
    });
  }

  it("ปฏิเสธโดยไม่ใส่เหตุผลหรือใส่แค่ช่องว่าง → reasonRequired และไม่แตะฐานข้อมูล", async () => {
    loginAs(adminId);
    const order = await findOrder(testDb.current!, "ENG-000002"); // pending

    expect(await setOrderStatus(order.id, "rejected")).toEqual({
      ok: false,
      error: "reasonRequired",
    });
    expect(await setOrderStatus(order.id, "rejected", "   \n\t  ")).toEqual({
      ok: false,
      error: "reasonRequired",
    });
    expect((await findOrder(testDb.current!, "ENG-000002")).status).toBe("pending");
    expect(await testDb.current!.select().from(adminLogs).where(eq(adminLogs.orderId, order.id))).toHaveLength(0);
  });

  it("ปฏิเสธโดยส่งเหตุผลเกินความยาวที่กำหนด → reasonTooLong", async () => {
    loginAs(adminId);
    const order = await findOrder(testDb.current!, "ENG-000002");

    expect(
      await setOrderStatus(order.id, "rejected", "ก".repeat(MAX_REJECTION_REASON_LENGTH + 1))
    ).toEqual({
      ok: false,
      error: "reasonTooLong",
    });
    expect((await findOrder(testDb.current!, "ENG-000002")).status).toBe("pending");
  });

  it("ปฏิเสธคำสั่งซื้อพร้อมเหตุผล → บันทึกเหตุผล (ตัดช่องว่าง) และบันทึกประวัติแอดมิน", async () => {
    loginAs(adminId);
    const order = await findOrder(testDb.current!, "ENG-000002"); // pending

    expect(
      await setOrderStatus(order.id, "rejected", "  ยอดเงินในสลิปไม่ตรงกับคำสั่งซื้อ  ")
    ).toEqual({ ok: true });

    const [updated] = await testDb.current!
      .select({ status: orders.status, rejectionReason: orders.rejectionReason })
      .from(orders)
      .where(eq(orders.id, order.id));
    expect(updated).toEqual({
      status: "rejected",
      rejectionReason: "ยอดเงินในสลิปไม่ตรงกับคำสั่งซื้อ",
    });
    const logs = await testDb.current!.select().from(adminLogs).where(eq(adminLogs.orderId, order.id));
    expect(logs).toHaveLength(1);
    expect(logs[0]).toMatchObject({
      adminId,
      adminName: "เจ้าหน้าที่ทดสอบ",
      action: "order_status_changed",
      details: { orderNumber: "ENG-000002", from: "pending", to: "rejected" },
    });
  });

  it("อนุมัติคำสั่งซื้อที่เคยถูกปฏิเสธ → เปลี่ยนเป็น verified และล้างเหตุผลการปฏิเสธ", async () => {
    loginAs(adminId);
    const order = await findOrder(testDb.current!, "ENG-000002");
    expect(await setOrderStatus(order.id, "verified")).toEqual({ ok: true });

    const [updated] = await testDb.current!
      .select({ status: orders.status, rejectionReason: orders.rejectionReason })
      .from(orders)
      .where(eq(orders.id, order.id));
    expect(updated).toEqual({ status: "verified", rejectionReason: null });
  });

  it("status ที่ไม่ใช่ verified/rejected → invalidStatus ไม่แตะฐานข้อมูล", async () => {
    loginAs(adminId);
    const order = await findOrder(testDb.current!, "ENG-000001");

    // @ts-expect-error — จำลองค่าที่ส่งมาจากเบราว์เซอร์แบบผิดรูปแบบ
    expect(await setOrderStatus(order.id, "pending")).toEqual({ ok: false, error: "invalidStatus" });
    expect((await findOrder(testDb.current!, "ENG-000001")).status).toBe("verified");
  });

  it("orderId ไม่ใช่ UUID → ok: false (ไม่ throw ออกไปที่หน้าเว็บ)", async () => {
    loginAs(adminId);
    const consoleError = vi.spyOn(console, "error").mockImplementation(() => {});

    expect(await setOrderStatus("not-a-uuid", "verified")).toEqual({ ok: false });

    consoleError.mockRestore();
  });

  it("บันทึกประวัติไม่สำเร็จ → ok: false และสถานะไม่เปลี่ยน", async () => {
    loginAs("00000000-0000-4000-8000-000000000000"); // ไม่มีในตาราง users
    const consoleError = vi.spyOn(console, "error").mockImplementation(() => {});
    const order = await findOrder(testDb.current!, "ENG-000003"); // rejected

    expect(await setOrderStatus(order.id, "verified")).toEqual({ ok: false });
    expect((await findOrder(testDb.current!, "ENG-000003")).status).toBe("rejected");

    consoleError.mockRestore();
  });

  it("setOrderPickupStatus: บันทึกรับเสื้อและยกเลิกการรับเสื้อ พร้อมคืน pickedUpAt เป็น ISO string", async () => {
    loginAs(adminId);
    const order = await findOrder(testDb.current!, "ENG-000001"); // verified

    const pickupRes = await setOrderPickupStatus(order.id, true);
    expect(pickupRes.ok).toBe(true);
    if (!pickupRes.ok) return;
    expect(typeof pickupRes.pickedUpAt).toBe("string");

    const cancelRes = await setOrderPickupStatus(order.id, false);
    expect(cancelRes).toEqual({ ok: true, pickedUpAt: null });
  });

  it("setOrderPickupStatus: คำสั่งซื้อที่ยังไม่อนุมัติ → notVerified", async () => {
    loginAs(adminId);
    const rejectedOrder = await findOrder(testDb.current!, "ENG-000003"); // rejected

    expect(await setOrderPickupStatus(rejectedOrder.id, true)).toEqual({
      ok: false,
      error: "notVerified",
    });
  });

  it("setOrderShippingStatus: บันทึกและยกเลิกการจัดส่งพัสดุ พร้อมคืน shippedAt และ trackingNumber", async () => {
    loginAs(adminId);
    const shippingOrderId = await seedShippingOrder(testDb.current!, {
      orderNumber: "ENG-000080",
      status: "verified",
    });

    const shipRes = await setOrderShippingStatus(shippingOrderId, true, "EF987654321TH");
    expect(shipRes.ok).toBe(true);
    if (!shipRes.ok) return;
    expect(typeof shipRes.shippedAt).toBe("string");
    expect(shipRes.trackingNumber).toBe("EF987654321TH");

    const cancelRes = await setOrderShippingStatus(shippingOrderId, false);
    expect(cancelRes).toEqual({ ok: true, shippedAt: null, trackingNumber: null });
  });
});
