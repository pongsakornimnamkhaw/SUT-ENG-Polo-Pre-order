import { afterEach, describe, expect, it, vi } from "vitest";
import { getPaymentQr } from "@/server/actions/orders";

// orders.ts มีฟังก์ชันที่ต้องล็อกอิน (ใช้ cookie ของ Next.js) แต่ getPaymentQr ไม่ต้อง จึงใช้ของปลอมแทนในเทสต์
vi.mock("@/server/auth/session", () => ({ requireUser: vi.fn(), requireAdmin: vi.fn() }));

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
