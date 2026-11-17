import { describe, expect, it } from "vitest";
import {
  calculateTotal,
  isValidQuantity,
  isValidSize,
  MAX_QUANTITY,
  MIN_QUANTITY,
  parseSizeQuantityText,
  SIZE_CHART,
  SIZES,
  UNIT_PRICE,
} from "@/lib/pricing";

describe("pricing", () => {
  it("ราคาต่อตัวคือ 350 บาท และจำนวน 1–10", () => {
    expect(UNIT_PRICE).toBe(350);
    expect(MIN_QUANTITY).toBe(1);
    expect(MAX_QUANTITY).toBe(10);
  });

  it("รับเฉพาะไซซ์ที่ขาย (XS ถึง 6XL)", () => {
    expect(isValidSize("XS")).toBe(true);
    expect(isValidSize("M")).toBe(true);
    expect(isValidSize("3XL")).toBe(true);
    expect(isValidSize("4XL")).toBe(true);
    expect(isValidSize("5XL")).toBe(true);
    expect(isValidSize("6XL")).toBe(true);
    expect(isValidSize("XXS")).toBe(false);
    expect(isValidSize("7XL")).toBe(false);
    expect(isValidSize("")).toBe(false);
  });

  it("SIZE_CHART ครบทุกไซซ์ XS–6XL ตามขนาดที่กำหนด", () => {
    expect(SIZE_CHART.map((row) => row.size)).toEqual([...SIZES]);
    expect(SIZE_CHART[0]).toEqual({ size: "XS", chest: 36, length: 25 });
    expect(SIZE_CHART[SIZE_CHART.length - 1]).toEqual({ size: "6XL", chest: 56, length: 31 });
  });

  it("parseSizeQuantityText แยกไซซ์และจำนวนได้ทั้งไซซ์ใหม่และเก่า", () => {
    expect(parseSizeQuantityText("XS×2")).toEqual({ size: "XS", quantity: 2 });
    expect(parseSizeQuantityText("4XL x 3")).toEqual({ size: "4XL", quantity: 3 });
    expect(parseSizeQuantityText("6xl*1")).toEqual({ size: "6XL", quantity: 1 });
    expect(parseSizeQuantityText("7XL×1")).toBeNull();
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
