import ExcelJS from "exceljs";
import { describe, expect, it } from "vitest";
import {
  buildOrdersWorkbook,
  exportFileName,
  formatThaiDateTime,
  summarizeBySize,
  type OrderExportRow,
} from "@/server/services/excel";

const verified: OrderExportRow = {
  orderNumber: "ENG-000001",
  createdAt: new Date("2026-11-06T13:00:00Z"),
  studentId: "B6512345",
  fullName: "สมชาย ใจดี",
  email: "somchai@example.com",
  phone: "0812345678",
  size: "M",
  quantity: 1,
  unitPrice: 350,
  totalAmount: 350,
  status: "verified",
  slip: { transferredAt: new Date("2026-11-07T07:32:00Z"), amount: 350, bankCode: "kbank" },
};

const pending: OrderExportRow = {
  ...verified,
  orderNumber: "ENG-000002",
  studentId: "B6609871",
  fullName: "กมลชนก แสงทอง",
  email: "kamon@example.com",
  phone: null,
  size: "S",
  quantity: 2,
  totalAmount: 700,
  status: "pending",
  slip: { transferredAt: new Date("2026-11-07T08:00:00Z"), amount: 650, bankCode: "bbl" },
};

const rejected: OrderExportRow = {
  ...verified,
  orderNumber: "ENG-000003",
  size: "M",
  quantity: 3,
  totalAmount: 1050,
  status: "rejected",
  slip: null,
};

async function load(buffer: ArrayBuffer) {
  const wb = new ExcelJS.Workbook();
  await wb.xlsx.load(buffer);
  return wb;
}

/** ค่าในแถว เริ่มจากคอลัมน์ A (exceljs เก็บช่องที่ 0 ว่างไว้ จึงตัดทิ้ง) */
function rowValues(sheet: ExcelJS.Worksheet, rowNumber: number) {
  return (sheet.getRow(rowNumber).values as ExcelJS.CellValue[]).slice(1);
}

describe("formatThaiDateTime", () => {
  it("แสดงเป็นเวลาไทย ปี พ.ศ.", () => {
    expect(formatThaiDateTime(new Date("2026-11-07T07:32:00Z"))).toBe("07/11/2569 14:32");
  });
});

describe("exportFileName", () => {
  it("ใช้วันเวลาไทย ปี ค.ศ.", () => {
    expect(exportFileName(new Date("2026-11-15T17:05:00Z"))).toBe("polo-orders-20261116-0005.xlsx");
  });
});

describe("summarizeBySize", () => {
  it("รวมจำนวนตามไซซ์ ครบทุกไซซ์ และไม่นับ rejected", () => {
    expect(summarizeBySize([verified, pending, rejected])).toEqual([
      { size: "XS", quantity: 0 },
      { size: "S", quantity: 2 },
      { size: "M", quantity: 1 },
      { size: "L", quantity: 0 },
      { size: "XL", quantity: 0 },
      { size: "2XL", quantity: 0 },
      { size: "3XL", quantity: 0 },
      { size: "4XL", quantity: 0 },
      { size: "5XL", quantity: 0 },
      { size: "6XL", quantity: 0 },
    ]);
  });
});

describe("buildOrdersWorkbook", () => {
  it("ชีตคำสั่งซื้อ: หัวตาราง + 1 แถวต่อคำสั่งซื้อ", async () => {
    const wb = await load(await buildOrdersWorkbook([verified, pending, rejected]));
    const sheet = wb.getWorksheet("คำสั่งซื้อ")!;
    expect(sheet.rowCount).toBe(4);
    expect(rowValues(sheet, 1)).toEqual([
      "เลขที่คำสั่งซื้อ",
      "วันที่สั่ง",
      "รหัสนักศึกษา",
      "ชื่อ-นามสกุล",
      "อีเมล",
      "เบอร์โทร",
      "ไซซ์",
      "จำนวน",
      "ราคาต่อตัว (บาท)",
      "ยอดรวม (บาท)",
      "สถานะ",
      "วันเวลาที่โอน",
      "ยอดที่โอน (บาท)",
      "ธนาคาร",
      "ยอดโอนตรงกัน",
    ]);
    expect(rowValues(sheet, 2)).toEqual([
      "ENG-000001",
      "06/11/2569 20:00",
      "B6512345",
      "สมชาย ใจดี",
      "somchai@example.com",
      "0812345678",
      "M",
      1,
      350,
      350,
      "ตรวจสอบเสร็จสิ้น",
      "07/11/2569 14:32",
      350,
      "กสิกรไทย",
      "ตรง",
    ]);
    // เบอร์โทรว่าง, ยอดโอนไม่ตรง
    expect(sheet.getRow(3).getCell(6).value).toBe("");
    expect(sheet.getRow(3).getCell(11).value).toBe("รอตรวจสอบ");
    expect(sheet.getRow(3).getCell(14).value).toBe("กรุงเทพ");
    expect(sheet.getRow(3).getCell(15).value).toBe("ไม่ตรง");
    // ไม่มีสลิป → ช่องสลิปว่าง
    expect(sheet.getRow(4).getCell(11).value).toBe("ข้อมูลไม่ถูกต้อง");
    expect(sheet.getRow(4).getCell(12).value).toBe("");
    expect(sheet.getRow(4).getCell(15).value).toBe("");
  });

  it("ชีตสรุปไซซ์: 10 ไซซ์ + แถวรวม", async () => {
    const wb = await load(await buildOrdersWorkbook([verified, pending, rejected]));
    const sheet = wb.getWorksheet("สรุปตามไซซ์")!;
    expect(sheet.rowCount).toBe(12);
    expect(rowValues(sheet, 1)).toEqual(["ไซซ์", "จำนวน (ตัว)"]);
    expect(rowValues(sheet, 2)).toEqual(["XS", 0]);
    expect(rowValues(sheet, 3)).toEqual(["S", 2]);
    expect(rowValues(sheet, 4)).toEqual(["M", 1]);
    expect(rowValues(sheet, 11)).toEqual(["6XL", 0]);
    expect(rowValues(sheet, 12)).toEqual(["รวม", 3]);
  });

  it("ไม่มีคำสั่งซื้อ → มีแต่หัวตาราง", async () => {
    const wb = await load(await buildOrdersWorkbook([]));
    expect(wb.getWorksheet("คำสั่งซื้อ")!.rowCount).toBe(1);
  });

  it("รหัสธนาคารที่ไม่รู้จัก → แสดงรหัสเดิม", async () => {
    const row = { ...verified, slip: { ...verified.slip!, bankCode: "xyz" } };
    const wb = await load(await buildOrdersWorkbook([row]));
    expect(wb.getWorksheet("คำสั่งซื้อ")!.getRow(2).getCell(14).value).toBe("xyz");
  });
});
