import { describe, expect, it } from "vitest";
import { buildPromptPayPayload, createPromptPayQrDataUrl, isValidPromptPayId } from "@/server/services/promptpay";

const PHONE = "0812345678";

describe("isValidPromptPayId", () => {
  it("รับเบอร์มือถือ 10 หลัก และเลข 13 หลัก (ขีด/ช่องว่างได้)", () => {
    expect(isValidPromptPayId("0812345678")).toBe(true);
    expect(isValidPromptPayId("081-234-5678")).toBe(true);
    expect(isValidPromptPayId("1234567890123")).toBe(true);
  });

  it("ปฏิเสธค่าว่างและความยาวผิด", () => {
    expect(isValidPromptPayId("")).toBe(false);
    expect(isValidPromptPayId("12345")).toBe(false);
  });
});

describe("buildPromptPayPayload", () => {
  it("เป็น Dynamic QR (tag 01 = 12) ซึ่งแอปธนาคารจะล็อกยอด", () => {
    expect(buildPromptPayPayload(PHONE, 1050).startsWith("000201010212")).toBe(true);
  });

  it("ใส่เลขพร้อมเพย์ของผู้รับ", () => {
    expect(buildPromptPayPayload(PHONE, 1050)).toContain("0016A000000677010111" + "01130066812345678");
  });

  it("ใส่ยอดเงินใน tag 54 แบบทศนิยม 2 ตำแหน่ง", () => {
    expect(buildPromptPayPayload(PHONE, 1050)).toContain("54071050.00");
    expect(buildPromptPayPayload(PHONE, 350)).toContain("5406350.00");
  });

  it("ปิดท้ายด้วย CRC (tag 63) 4 หลัก", () => {
    expect(buildPromptPayPayload(PHONE, 350)).toMatch(/6304[0-9A-F]{4}$/);
  });

  it("ยอดคนละค่าได้ข้อความคนละแบบ", () => {
    expect(buildPromptPayPayload(PHONE, 350)).not.toBe(buildPromptPayPayload(PHONE, 700));
  });

  it("ปฏิเสธยอด 0 หรือติดลบ", () => {
    expect(() => buildPromptPayPayload(PHONE, 0)).toThrow(RangeError);
    expect(() => buildPromptPayPayload(PHONE, -350)).toThrow(RangeError);
  });

  it("ปฏิเสธเลขพร้อมเพย์ผิดรูปแบบ", () => {
    expect(() => buildPromptPayPayload("12345", 350)).toThrow();
  });
});

describe("createPromptPayQrDataUrl", () => {
  it("คืนรูป PNG แบบ data URL", async () => {
    const url = await createPromptPayQrDataUrl(PHONE, 350);
    expect(url.startsWith("data:image/png;base64,")).toBe(true);
  });
});
