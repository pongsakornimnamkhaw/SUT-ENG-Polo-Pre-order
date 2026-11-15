import { describe, expect, it } from "vitest";
import { calculateTotal, isValidQuantity, isValidSize, MAX_QUANTITY, MIN_QUANTITY, UNIT_PRICE } from "@/lib/pricing";

describe("pricing", () => {
  it("ราคาต่อตัวคือ 350 บาท และจำนวน 1–10", () => {
    expect(UNIT_PRICE).toBe(350);
    expect(MIN_QUANTITY).toBe(1);
    expect(MAX_QUANTITY).toBe(10);
  });

  it("รับเฉพาะไซซ์ที่ขาย", () => {
    expect(isValidSize("M")).toBe(true);
    expect(isValidSize("3XL")).toBe(true);
    expect(isValidSize("XS")).toBe(false);
    expect(isValidSize("")).toBe(false);
  });

  it("รับเฉพาะจำนวนเต็ม 1–10", () => {
    expect(isValidQuantity(1)).toBe(true);
    expect(isValidQuantity(10)).toBe(true);
    expect(isValidQuantity(0)).toBe(false);
    expect(isValidQuantity(11)).toBe(false);
    expect(isValidQuantity(2.5)).toBe(false);
    expect(isValidQuantity(Number.NaN)).toBe(false);
  });

  it("ยอดรวม = 350 × จำนวน", () => {
    expect(calculateTotal(1)).toBe(350);
    expect(calculateTotal(3)).toBe(1050);
    expect(calculateTotal(10)).toBe(3500);
  });

  it("จำนวนผิดต้องโยน RangeError", () => {
    expect(() => calculateTotal(0)).toThrow(RangeError);
    expect(() => calculateTotal(11)).toThrow(RangeError);
  });
});
