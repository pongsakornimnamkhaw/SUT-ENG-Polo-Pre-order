import { describe, expect, it } from "vitest";
import { findDuplicateSlips } from "@/lib/duplicate-slips";
import { detectSlipMimeType } from "@/lib/product";

describe("findDuplicateSlips", () => {
  const at = new Date("2026-11-20T03:15:00Z");

  it("สลิปที่วันเวลา (นาทีเดียวกัน) ยอด และธนาคารตรงกัน → เตือนทั้งสองคำสั่งซื้อ", () => {
    const result = findDuplicateSlips([
      { orderNumber: "ENG-000001", transferredAt: at, amount: "350.00", bankCode: "kbank" },
      { orderNumber: "ENG-000002", transferredAt: new Date(at.getTime() + 20_000), amount: 350, bankCode: "kbank" },
      { orderNumber: "ENG-000003", transferredAt: at, amount: "350.00", bankCode: "scb" }, // ต่างธนาคาร
    ]);
    expect(result.get("ENG-000001")).toEqual(["ENG-000002"]);
    expect(result.get("ENG-000002")).toEqual(["ENG-000001"]);
    expect(result.has("ENG-000003")).toBe(false);
  });

  it("ยอดต่างกัน → ไม่ซ้ำ", () => {
    const result = findDuplicateSlips([
      { orderNumber: "ENG-000001", transferredAt: at, amount: 350, bankCode: "kbank" },
      { orderNumber: "ENG-000002", transferredAt: at, amount: 700, bankCode: "kbank" },
    ]);
    expect(result.size).toBe(0);
  });
});

describe("detectSlipMimeType (ตรวจชนิดไฟล์จากเนื้อไฟล์จริง)", () => {
  it.each([
    [[0xff, 0xd8, 0xff, 0xe0], "image/jpeg"],
    [[0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a], "image/png"],
    [[0x25, 0x50, 0x44, 0x46, 0x2d, 0x31], "application/pdf"],
    [[0x3c, 0x73, 0x76, 0x67], null], // "<svg"
    [[], null],
  ])("%j → %s", (bytes, expected) => {
    expect(detectSlipMimeType(new Uint8Array(bytes))).toBe(expected);
  });
});
