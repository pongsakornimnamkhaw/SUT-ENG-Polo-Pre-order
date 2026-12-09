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
  deliveryMethod: "pickup",
  shippingFee: 0,
  totalAmount: 350,
  status: "verified",
  pickedUpAt: null,
  shippedAt: null,
  recipientName: null,
  recipientPhone: null,
  shippingAddress: null,
  shippingPostalCode: null,
  trackingNumber: null,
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

const shippingVerified: OrderExportRow = {
  ...verified,
  orderNumber: "ENG-000004",
  size: "L",
  quantity: 2,
  unitPrice: 250,
  deliveryMethod: "shipping",
  shippingFee: 50,
  totalAmount: 550,
  status: "verified",
  shippedAt: new Date("2026-11-08T03:00:00Z"),
  recipientName: "วิชัย ส่งไว",
  recipientPhone: "0891112222",
  shippingAddress: "111 ถ.มหาวิทยาลัย ต.สุรนารี",
  shippingPostalCode: "30000",
  trackingNumber: "EF123456789TH",
  slip: { transferredAt: new Date("2026-11-07T09:00:00Z"), amount: 550, bankCode: "scb" },
};

const shippingCancelled: OrderExportRow = {
  ...shippingVerified,
  orderNumber: "ENG-000005",
  status: "cancelled",
  shippedAt: null,
  trackingNumber: null,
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
  it("รวมจำนวนตามไซซ์ ครบทุกไซซ์ และไม่นับ rejected หรือ cancelled", () => {
    expect(summarizeBySize([verified, pending, rejected, shippingCancelled])).toEqual([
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
  it("ชีตคำสั่งซื้อ: หัวตาราง 23 คอลัมน์ + 1 แถวต่อคำสั่งซื้อ", async () => {
    const wb = await load(await buildOrdersWorkbook([verified, pending, rejected, shippingVerified]));
    const sheet = wb.getWorksheet("คำสั่งซื้อ")!;
    expect(sheet.rowCount).toBe(5);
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
      "วิธีรับเสื้อ",
      "ค่าจัดส่ง (บาท)",
      "ยอดรวม (บาท)",
      "สถานะ",
      "วันเวลาที่โอน",
      "ยอดที่โอน (บาท)",
      "ธนาคาร",
      "ยอดโอนตรงกัน",
      "สถานะการรับ/จัดส่ง",
      "ชื่อผู้รับ",
      "เบอร์โทรผู้รับ",
      "ที่อยู่จัดส่ง",
      "รหัสไปรษณีย์",
      "เลขพัสดุ",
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
      "รับด้วยตนเอง",
      0,
      350,
      "ตรวจสอบเสร็จสิ้น",
      "07/11/2569 14:32",
      350,
      "กสิกรไทย",
      "ตรง",
      "รอรับเสื้อ",
      "",
      "",
      "",
      "",
      "",
    ]);
    // เบอร์โทรว่าง, ยอดโอนไม่ตรง
    expect(sheet.getRow(3).getCell(6).value).toBe("");
    expect(sheet.getRow(3).getCell(13).value).toBe("รอตรวจสอบ");
    expect(sheet.getRow(3).getCell(16).value).toBe("กรุงเทพ");
    expect(sheet.getRow(3).getCell(17).value).toBe("ไม่ตรง");
    // ไม่มีสลิป → ช่องสลิปว่าง
    expect(sheet.getRow(4).getCell(13).value).toBe("ข้อมูลไม่ถูกต้อง");
    expect(sheet.getRow(4).getCell(14).value).toBe("");
    expect(sheet.getRow(4).getCell(17).value).toBe("");
    // แถวจัดส่งพัสดุ
    expect(sheet.getRow(5).getCell(10).value).toBe("จัดส่งพัสดุ");
    expect(sheet.getRow(5).getCell(11).value).toBe(50);
    expect(sheet.getRow(5).getCell(18).value).toBe("จัดส่งแล้ว");
    expect(sheet.getRow(5).getCell(19).value).toBe("วิชัย ส่งไว");
    expect(sheet.getRow(5).getCell(22).value).toBe("30000");
    expect(sheet.getRow(5).getCell(23).value).toBe("EF123456789TH");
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

  it("ชีตรายการจัดส่งพัสดุ: แสดงเฉพาะแบบจัดส่งที่ไม่ถูกปฏิเสธและไม่ถูกยกเลิก", async () => {
    const rejectedShipping: OrderExportRow = {
      ...shippingVerified,
      orderNumber: "ENG-000006",
      status: "rejected",
      shippedAt: null,
      trackingNumber: null,
    };
    const wb = await load(
      await buildOrdersWorkbook([
        verified,
        pending,
        shippingVerified,
        shippingCancelled,
        rejectedShipping,
      ]),
    );
    const sheet = wb.getWorksheet("รายการจัดส่งพัสดุ")!;
    expect(sheet.rowCount).toBe(2); // header + shippingVerified เท่านั้น
    expect(rowValues(sheet, 1)).toEqual([
      "เลขที่คำสั่งซื้อ",
      "สถานะชำระเงิน",
      "สถานะจัดส่ง",
      "ชื่อผู้รับ",
      "เบอร์โทรผู้รับ",
      "ที่อยู่จัดส่ง",
      "รหัสไปรษณีย์",
      "ไซซ์",
      "จำนวน",
      "เลขพัสดุ",
      "วันเวลาที่จัดส่ง",
    ]);
    expect(rowValues(sheet, 2)).toEqual([
      "ENG-000004",
      "ตรวจสอบเสร็จสิ้น",
      "จัดส่งแล้ว",
      "วิชัย ส่งไว",
      "0891112222",
      "111 ถ.มหาวิทยาลัย ต.สุรนารี",
      "30000",
      "L",
      2,
      "EF123456789TH",
      "08/11/2569 10:00",
    ]);
  });

  it("ไม่มีคำสั่งซื้อ → มีแต่หัวตารางทั้ง 3 ชีต", async () => {
    const wb = await load(await buildOrdersWorkbook([]));
    expect(wb.getWorksheet("คำสั่งซื้อ")!.rowCount).toBe(1);
    expect(wb.getWorksheet("รายการจัดส่งพัสดุ")!.rowCount).toBe(1);
  });

  it("รหัสธนาคารที่ไม่รู้จัก → แสดงรหัสเดิม", async () => {
    const row = { ...verified, slip: { ...verified.slip!, bankCode: "xyz" } };
    const wb = await load(await buildOrdersWorkbook([row]));
    expect(wb.getWorksheet("คำสั่งซื้อ")!.getRow(2).getCell(16).value).toBe("xyz");
  });

  it("บุคคลภายนอก (studentId = null) → แสดง 'บุคคลภายนอก' ในคอลัมน์รหัสนักศึกษา", async () => {
    const externalRow: OrderExportRow = {
      ...verified,
      orderNumber: "ENG-000099",
      studentId: null,
      fullName: "สมศักดิ์ บุคคลภายนอก",
      email: "guest@gmail.com",
    };
    const wb = await load(await buildOrdersWorkbook([externalRow]));
    expect(wb.getWorksheet("คำสั่งซื้อ")!.getRow(2).getCell(3).value).toBe("บุคคลภายนอก");
  });
});
