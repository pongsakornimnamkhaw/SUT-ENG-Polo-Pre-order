import { describe, expect, it } from "vitest";
import { getOrderWindowState, parseBangkokDateTimeLocal, toBangkokDateTimeLocal } from "@/lib/order-window";

const now = new Date("2026-11-20T05:00:00Z"); // 12:00 เวลาไทย

describe("getOrderWindowState", () => {
  it("ไม่ได้ตั้งค่า → เปิดตลอด", () => {
    expect(getOrderWindowState({ opensAt: null, closesAt: null }, now)).toBe("open");
  });
  it("ยังไม่ถึงวันเปิด → upcoming", () => {
    expect(getOrderWindowState({ opensAt: "2026-11-21T00:00:00Z", closesAt: null }, now)).toBe("upcoming");
  });
  it("เลยวันปิด (ถึงเวลาปิดพอดีก็นับว่าปิด) → closed", () => {
    expect(getOrderWindowState({ opensAt: null, closesAt: "2026-11-20T05:00:00Z" }, now)).toBe("closed");
  });
  it("อยู่ระหว่างวันเปิดและวันปิด → open", () => {
    expect(getOrderWindowState({ opensAt: "2026-11-19T00:00:00Z", closesAt: "2026-11-30T00:00:00Z" }, now)).toBe("open");
  });
});

describe("datetime-local ↔ เวลาไทย", () => {
  it("แปลงค่าจากช่องกรอกเป็นเวลาไทย และแปลงกลับได้ค่าเดิม", () => {
    const date = parseBangkokDateTimeLocal("2026-11-20T09:30");
    expect(date?.toISOString()).toBe("2026-11-20T02:30:00.000Z");
    expect(toBangkokDateTimeLocal(date!.toISOString())).toBe("2026-11-20T09:30");
  });
  it("ค่าว่าง → null / รูปแบบผิด → undefined", () => {
    expect(parseBangkokDateTimeLocal("")).toBeNull();
    expect(parseBangkokDateTimeLocal("20/11/2026")).toBeUndefined();
    expect(toBangkokDateTimeLocal(null)).toBe("");
  });
});
