import { describe, expect, it } from "vitest";
import {
  buildBillPaymentPayload,
  buildPromptPayPayload,
  computeEmvCrc16,
  createBillPaymentQrDataUrl,
  createPromptPayQrDataUrl,
  isValidBillerId,
  isValidBillerRef,
  isValidPromptPayId,
  normalizeBillerRef,
} from "@/server/services/promptpay";

const PHONE = "0812345678";
const BILLER_ID = "012345678901234";
const REF1 = "TESTREF1";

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

describe("computeEmvCrc16", () => {
  it("คำนวณ CRC16 ตรงกับ Raw QR Bill Payment ตัวอย่าง (AF75)", () => {
    const rawWithoutCrc =
      "00020101021130510016A00000067701011201150123456789012340208TESTREF153037645802TH6304";
    expect(computeEmvCrc16(rawWithoutCrc)).toBe("AF75");
  });
});

describe("isValidBillerId / isValidBillerRef / normalizeBillerRef", () => {
  it("ตรวจ Biller ID 15 หลัก", () => {
    expect(isValidBillerId(BILLER_ID)).toBe(true);
    expect(isValidBillerId("0994-000288654-30")).toBe(true);
    expect(isValidBillerId("0812345678")).toBe(false);
    expect(isValidBillerId("")).toBe(false);
  });

  it("ตรวจ Ref1/Ref2 ตามรูปแบบ A-Z, a-z, 0-9 ไม่เกิน 20 ตัว", () => {
    expect(isValidBillerRef("TESTREF1")).toBe(true);
    expect(isValidBillerRef("ENG000001")).toBe(true);
    expect(isValidBillerRef("")).toBe(false);
    expect(isValidBillerRef("ENG-000001")).toBe(false);
    expect(isValidBillerRef("A".repeat(21))).toBe(false);
  });

  it("normalizeBillerRef ตัดอักขระพิเศษ (เช่น ขีด) และจำกัด 20 ตัว", () => {
    expect(normalizeBillerRef("ENG-000001")).toBe("ENG000001");
    expect(normalizeBillerRef("ABC-12345678901234567890")).toBe("ABC12345678901234567");
  });
});

describe("buildBillPaymentPayload", () => {
  it("สร้าง Dynamic QR (tag 01 = 12) พร้อม Tag 30 (AID, Biller ID, Ref1, Ref2)", () => {
    const payload = buildBillPaymentPayload({ billerId: BILLER_ID, ref1: REF1, ref2: "ENG000001" }, 1050);

    expect(payload.startsWith("000201010212")).toBe(true);
    expect(payload).toContain("30640016A00000067701011201150123456789012340208TESTREF10309ENG000001");
    expect(payload).toContain("530376454071050.005802TH");
    expect(payload).toMatch(/6304[0-9A-F]{4}$/);

    // ตรวจสอบ CRC ท้ายสตริง
    const bodyWithCrcTag = payload.slice(0, -4);
    const crc = payload.slice(-4);
    expect(computeEmvCrc16(bodyWithCrcTag)).toBe(crc);
  });

  it("กรณีไม่ระบุ Ref2 จะไม่ใส่ sub-tag 03 และตรงกับ Tag 30 ยาว 51", () => {
    const payload = buildBillPaymentPayload({ billerId: BILLER_ID, ref1: REF1 }, 350);
    expect(payload).toContain("30510016A00000067701011201150123456789012340208TESTREF1");
    expect(payload).toContain("53037645406350.005802TH");
  });

  it("ปฏิเสธยอด 0 หรือติดลบ, Biller ID ผิด, หรือ Ref ผิด", () => {
    expect(() => buildBillPaymentPayload({ billerId: BILLER_ID, ref1: REF1 }, 0)).toThrow(RangeError);
    expect(() => buildBillPaymentPayload({ billerId: BILLER_ID, ref1: REF1 }, -350)).toThrow(RangeError);
    expect(() => buildBillPaymentPayload({ billerId: "12345", ref1: REF1 }, 350)).toThrow();
    expect(() => buildBillPaymentPayload({ billerId: BILLER_ID, ref1: "STATION-1" }, 350)).toThrow();
    expect(() => buildBillPaymentPayload({ billerId: BILLER_ID, ref1: REF1, ref2: "ENG-001" }, 350)).toThrow();
  });
});

describe("createBillPaymentQrDataUrl", () => {
  it("คืนรูป PNG แบบ data URL", async () => {
    const url = await createBillPaymentQrDataUrl({ billerId: BILLER_ID, ref1: REF1, ref2: "ENG000001" }, 350);
    expect(url.startsWith("data:image/png;base64,")).toBe(true);
  });
});
