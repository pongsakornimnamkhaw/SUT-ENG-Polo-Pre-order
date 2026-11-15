import { eq } from "drizzle-orm";
import { afterEach, beforeAll, describe, expect, it, vi } from "vitest";
import type { Database } from "@/server/db";
import { adminLogs } from "@/server/db/schema";
import { requireAdmin } from "@/server/auth/session";
import { getPaymentQr, setOrderStatus } from "@/server/actions/orders";
import { createTestDb, findOrder, seedAdmin, seedSampleOrders } from "../../../test/helpers/test-db";

// orders.ts มีฟังก์ชันที่ต้องล็อกอิน (ใช้ cookie ของ Next.js) จึงใช้ของปลอมแทนในเทสต์
vi.mock("@/server/auth/session", () => ({ requireUser: vi.fn(), requireAdmin: vi.fn() }));

// ให้ Server Action ใช้ฐานข้อมูลเทสต์แทนฐานข้อมูลจริง
const testDb = vi.hoisted(() => ({ current: undefined as Database | undefined }));
vi.mock("@/server/db", () => ({ getDb: async () => testDb.current }));

afterEach(() => {
  vi.unstubAllEnvs();
});

describe("getPaymentQr", () => {
  it("คืนยอดที่คำนวณฝั่งเซิร์ฟเวอร์ และรูป QR", async () => {
    vi.stubEnv("PROMPTPAY_ID", "0812345678");
    const result = await getPaymentQr({ size: "XL", quantity: 3 });
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.amount).toBe(1050);
    expect(result.qrDataUrl.startsWith("data:image/png;base64,")).toBe(true);
  });

  it("ไซซ์ผิด → invalidOrder", async () => {
    vi.stubEnv("PROMPTPAY_ID", "0812345678");
    expect(await getPaymentQr({ size: "XS", quantity: 1 })).toEqual({ ok: false, error: "invalidOrder" });
  });

  it("จำนวนผิด → invalidOrder", async () => {
    vi.stubEnv("PROMPTPAY_ID", "0812345678");
    expect(await getPaymentQr({ size: "M", quantity: 0 })).toEqual({ ok: false, error: "invalidOrder" });
    expect(await getPaymentQr({ size: "M", quantity: 11 })).toEqual({ ok: false, error: "invalidOrder" });
  });

  it("ยังไม่ตั้ง PROMPTPAY_ID → notConfigured", async () => {
    vi.stubEnv("PROMPTPAY_ID", "");
    expect(await getPaymentQr({ size: "M", quantity: 1 })).toEqual({ ok: false, error: "notConfigured" });
  });

  it("PROMPTPAY_ID ผิดรูปแบบ → notConfigured", async () => {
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
    vi.mocked(requireAdmin).mockResolvedValue({
      id,
      fullName: "เจ้าหน้าที่ทดสอบ",
      email: "staff@example.com",
      studentId: null,
      role: "admin",
    });
  }

  it("ปฏิเสธคำสั่งซื้อ → บันทึกประวัติเป็นชื่อแอดมินที่ล็อกอินอยู่", async () => {
    loginAs(adminId);
    const order = await findOrder(testDb.current!, "ENG-000002"); // pending

    expect(await setOrderStatus(order.id, "rejected")).toEqual({ ok: true });

    expect((await findOrder(testDb.current!, "ENG-000002")).status).toBe("rejected");
    const logs = await testDb.current!.select().from(adminLogs).where(eq(adminLogs.orderId, order.id));
    expect(logs).toHaveLength(1);
    expect(logs[0]).toMatchObject({
      adminId,
      adminName: "เจ้าหน้าที่ทดสอบ",
      action: "order_status_changed",
      details: { orderNumber: "ENG-000002", from: "pending", to: "rejected" },
    });
  });

  it("status ที่ไม่ใช่ verified/rejected → ok: false ไม่แตะฐานข้อมูล", async () => {
    loginAs(adminId);
    const order = await findOrder(testDb.current!, "ENG-000001");

    // @ts-expect-error — จำลองค่าที่ส่งมาจากเบราว์เซอร์แบบผิดรูปแบบ
    expect(await setOrderStatus(order.id, "pending")).toEqual({ ok: false });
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
});
