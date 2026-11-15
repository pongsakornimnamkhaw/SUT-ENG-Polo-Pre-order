import { describe, expect, it } from "vitest";
import { cleanCode } from "@/lib/clean-input";

describe("cleanCode", () => {
  it("ค่าปกติไม่เปลี่ยน", () => {
    expect(cleanCode("B6777777")).toBe("B6777777");
    expect(cleanCode("user@example.com")).toBe("user@example.com");
  });

  it("ตัดช่องว่างหน้า-หลัง", () => {
    expect(cleanCode("  B6777777 \n")).toBe("B6777777");
  });

  it("ตัดอักขระมองไม่เห็นที่ติดมาตอนวาง (zero-width space/joiner, BOM, word joiner)", () => {
    expect(cleanCode("B​6777777")).toBe("B6777777");
    expect(cleanCode("﻿B6777777‍")).toBe("B6777777");
    expect(cleanCode("B67⁠77777")).toBe("B6777777");
  });

  it("ตัดเครื่องหมายประกอบ (combining mark) ที่ไม่มีตัวอักษรฐาน เช่น สระ/พินทุของไทยที่ติดมาจากแป้นพิมพ์ไทย", () => {
    // เคสจริง: รหัสนักศึกษาที่ผู้ใช้พิมพ์ถูกนำหน้าด้วย U+0E3A ซึ่งมองไม่เห็น ทำให้ไม่ผ่านการตรวจรูปแบบ
    expect(cleanCode("ฺB6729943")).toBe("B6729943");
    expect(cleanCode("B6729943ั")).toBe("B6729943");
    expect(cleanCode("B́6729943")).toBe("B6729943");
  });

  it("แปลงตัวอักษร/ตัวเลข full-width เป็นแบบปกติ", () => {
    expect(cleanCode("Ｂ６７７７７７７")).toBe("B6777777");
    expect(cleanCode("ｕｓｅｒ＠example.com")).toBe("user@example.com");
  });

  it("ช่องว่างกลางค่า (ที่ไม่ใช่ส่วนหน้า-หลัง) ไม่ถูกลบ เพื่อให้ตรวจรูปแบบแล้วปฏิเสธตามปกติ", () => {
    expect(cleanCode("B677 7777")).toBe("B677 7777");
  });
});
