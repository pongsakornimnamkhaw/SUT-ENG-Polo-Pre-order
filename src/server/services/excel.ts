// สร้างไฟล์ Excel ของคำสั่งซื้อ (ไม่ยุ่งกับฐานข้อมูล รับข้อมูลที่ดึงมาแล้วจาก order-export.ts)
import "server-only";
import ExcelJS from "exceljs";
import { SIZES, type Size } from "@/lib/pricing";
import type { Order } from "@/server/db/schema";
import th from "../../../messages/th.json";

/** ข้อมูล 1 แถวในไฟล์ Excel (1 คำสั่งซื้อ + สลิปล่าสุด + ข้อมูลจัดส่ง) */
export interface OrderExportRow {
  orderNumber: string;
  createdAt: Date;
  studentId: string | null;
  fullName: string;
  email: string;
  phone: string | null;
  size: Order["size"];
  quantity: number;
  unitPrice: number;
  deliveryMethod: Order["deliveryMethod"];
  shippingFee: number;
  totalAmount: number;
  status: Order["status"];
  pickedUpAt: Date | null;
  shippedAt: Date | null;
  recipientName: string | null;
  recipientPhone: string | null;
  shippingAddress: string | null;
  shippingPostalCode: string | null;
  trackingNumber: string | null;
  /** สลิปล่าสุด (null = ยังไม่มีสลิป) */
  slip: { transferredAt: Date; amount: number; bankCode: string } | null;
}

export const XLSX_CONTENT_TYPE =
  "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet";

const STATUS_LABELS: Record<Order["status"], string> = {
  pending: "รอตรวจสอบ",
  verified: "ตรวจสอบเสร็จสิ้น",
  rejected: "ข้อมูลไม่ถูกต้อง",
  cancelled: "ยกเลิกแล้ว",
};

const DELIVERY_LABELS: Record<Order["deliveryMethod"], string> = {
  pickup: "รับด้วยตนเอง",
  shipping: "จัดส่งพัสดุ",
};

function fulfillmentLabel(row: OrderExportRow): string {
  if (row.status !== "verified") return "";
  if (row.deliveryMethod === "shipping") {
    return row.shippedAt ? "จัดส่งแล้ว" : "รอจัดส่ง";
  }
  return row.pickedUpAt ? "รับเสื้อแล้ว" : "รอรับเสื้อ";
}

function shippingStatusLabel(row: OrderExportRow): string {
  if (row.shippedAt) return "จัดส่งแล้ว";
  if (row.status === "verified") return "รอจัดส่ง";
  return "รอตรวจสลิป";
}

const BANK_LABELS: Record<string, string> = th.SlipPage.banks;

const TIME_ZONE = "Asia/Bangkok";

/** แยกวันเวลาเป็นส่วน ๆ ตามเวลาไทย (calendar: "buddhist" = ปี พ.ศ., "gregory" = ปี ค.ศ.) */
function bangkokParts(date: Date, calendar: "buddhist" | "gregory") {
  const formatter = new Intl.DateTimeFormat(`th-TH-u-ca-${calendar}-nu-latn`, {
    timeZone: TIME_ZONE,
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  });
  const parts = Object.fromEntries(formatter.formatToParts(date).map((p) => [p.type, p.value]));
  return {
    day: parts.day,
    month: parts.month,
    year: parts.year,
    hour: parts.hour,
    minute: parts.minute,
  };
}

/** วันเวลาไทย ปี พ.ศ. เช่น "07/11/2569 14:32" (รูปแบบเดียวกับหน้า Admin) */
export function formatThaiDateTime(date: Date): string {
  const p = bangkokParts(date, "buddhist");
  return `${p.day}/${p.month}/${p.year} ${p.hour}:${p.minute}`;
}

/** ชื่อไฟล์ดาวน์โหลด เช่น "polo-orders-20261115-1432.xlsx" (เวลาไทย ปี ค.ศ.) */
export function exportFileName(now: Date): string {
  const p = bangkokParts(now, "gregory");
  return `polo-orders-${p.year}${p.month}${p.day}-${p.hour}${p.minute}.xlsx`;
}

/** จำนวนเสื้อแยกตามไซซ์ (ไม่นับคำสั่งซื้อที่ข้อมูลไม่ถูกต้องและที่ยกเลิกแล้ว) ใช้สั่งผลิต */
export function summarizeBySize(rows: OrderExportRow[]): { size: Size; quantity: number }[] {
  return SIZES.map((size) => ({
    size,
    quantity: rows
      .filter((row) => row.status !== "rejected" && row.status !== "cancelled" && row.size === size)
      .reduce((sum, row) => sum + row.quantity, 0),
  }));
}

/** ทำหัวตารางเป็นตัวหนา พื้นสีเทา และตรึงแถวแรกไว้ตอนเลื่อน */
function styleHeader(sheet: ExcelJS.Worksheet) {
  const header = sheet.getRow(1);
  header.font = { bold: true };
  header.fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FFF3EEEC" } };
  sheet.views = [{ state: "frozen", ySplit: 1 }];
}

/** สร้างไฟล์ Excel 3 ชีต: "คำสั่งซื้อ", "สรุปตามไซซ์" และ "รายการจัดส่งพัสดุ" */
export async function buildOrdersWorkbook(rows: OrderExportRow[]): Promise<ArrayBuffer> {
  const workbook = new ExcelJS.Workbook();
  workbook.creator = "SUT ENG Polo Pre-order";

  // ---------- ชีต 1: คำสั่งซื้อ ----------
  const orders = workbook.addWorksheet("คำสั่งซื้อ");
  orders.columns = [
    { header: "เลขที่คำสั่งซื้อ", key: "orderNumber", width: 14 },
    { header: "วันที่สั่ง", key: "createdAt", width: 18 },
    { header: "รหัสนักศึกษา", key: "studentId", width: 14 },
    { header: "ชื่อ-นามสกุล", key: "fullName", width: 26 },
    { header: "อีเมล", key: "email", width: 28 },
    { header: "เบอร์โทร", key: "phone", width: 14 },
    { header: "ไซซ์", key: "size", width: 8 },
    { header: "จำนวน", key: "quantity", width: 8 },
    { header: "ราคาต่อตัว (บาท)", key: "unitPrice", width: 16, style: { numFmt: "#,##0" } },
    { header: "วิธีรับเสื้อ", key: "deliveryMethod", width: 14 },
    { header: "ค่าจัดส่ง (บาท)", key: "shippingFee", width: 15, style: { numFmt: "#,##0" } },
    { header: "ยอดรวม (บาท)", key: "totalAmount", width: 14, style: { numFmt: "#,##0" } },
    { header: "สถานะ", key: "status", width: 18 },
    { header: "วันเวลาที่โอน", key: "transferredAt", width: 18 },
    { header: "ยอดที่โอน (บาท)", key: "slipAmount", width: 16, style: { numFmt: "#,##0.00" } },
    { header: "ธนาคาร", key: "bank", width: 16 },
    { header: "ยอดโอนตรงกัน", key: "amountMatched", width: 14 },
    { header: "สถานะการรับ/จัดส่ง", key: "fulfillmentStatus", width: 18 },
    { header: "ชื่อผู้รับ", key: "recipientName", width: 24 },
    { header: "เบอร์โทรผู้รับ", key: "recipientPhone", width: 15 },
    { header: "ที่อยู่จัดส่ง", key: "shippingAddress", width: 40 },
    { header: "รหัสไปรษณีย์", key: "shippingPostalCode", width: 14 },
    { header: "เลขพัสดุ", key: "trackingNumber", width: 20 },
  ];

  for (const row of rows) {
    const slip = row.slip;
    orders.addRow({
      orderNumber: row.orderNumber,
      createdAt: formatThaiDateTime(row.createdAt),
      // ใส่เป็นข้อความ เพื่อไม่ให้ Excel ตัดเลข 0 หน้าเบอร์โทร/รหัสไปรษณีย์ทิ้ง (บุคคลภายนอกใส่ "บุคคลภายนอก")
      studentId: row.studentId ?? "บุคคลภายนอก",
      fullName: row.fullName,
      email: row.email,
      phone: row.phone ?? "",
      size: row.size,
      quantity: row.quantity,
      unitPrice: row.unitPrice,
      deliveryMethod: DELIVERY_LABELS[row.deliveryMethod],
      shippingFee: row.shippingFee,
      totalAmount: row.totalAmount,
      status: STATUS_LABELS[row.status],
      transferredAt: slip ? formatThaiDateTime(slip.transferredAt) : "",
      slipAmount: slip ? slip.amount : "",
      bank: slip ? (BANK_LABELS[slip.bankCode] ?? slip.bankCode) : "",
      amountMatched: slip ? (slip.amount === row.totalAmount ? "ตรง" : "ไม่ตรง") : "",
      fulfillmentStatus: fulfillmentLabel(row),
      recipientName: row.recipientName ?? "",
      recipientPhone: row.recipientPhone ?? "",
      shippingAddress: row.shippingAddress ?? "",
      shippingPostalCode: row.shippingPostalCode ?? "",
      trackingNumber: row.trackingNumber ?? "",
    });
  }

  styleHeader(orders);
  orders.autoFilter = { from: { row: 1, column: 1 }, to: { row: 1, column: orders.columnCount } };

  // ---------- ชีต 2: สรุปตามไซซ์ (ใช้สั่งผลิต) ----------
  const summary = workbook.addWorksheet("สรุปตามไซซ์");
  summary.columns = [
    { header: "ไซซ์", key: "size", width: 10 },
    { header: "จำนวน (ตัว)", key: "quantity", width: 14 },
  ];
  const bySize = summarizeBySize(rows);
  summary.addRows(bySize);
  const totalRow = summary.addRow({
    size: "รวม",
    quantity: bySize.reduce((sum, item) => sum + item.quantity, 0),
  });
  totalRow.font = { bold: true };
  styleHeader(summary);

  // ---------- ชีต 3: รายการจัดส่งพัสดุ (สำหรับทีมแพ็กและส่งขนส่ง) ----------
  const shipping = workbook.addWorksheet("รายการจัดส่งพัสดุ");
  shipping.columns = [
    { header: "เลขที่คำสั่งซื้อ", key: "orderNumber", width: 14 },
    { header: "สถานะชำระเงิน", key: "paymentStatus", width: 18 },
    { header: "สถานะจัดส่ง", key: "shippingStatus", width: 14 },
    { header: "ชื่อผู้รับ", key: "recipientName", width: 24 },
    { header: "เบอร์โทรผู้รับ", key: "recipientPhone", width: 15 },
    { header: "ที่อยู่จัดส่ง", key: "shippingAddress", width: 42 },
    { header: "รหัสไปรษณีย์", key: "shippingPostalCode", width: 14 },
    { header: "ไซซ์", key: "size", width: 8 },
    { header: "จำนวน", key: "quantity", width: 8 },
    { header: "เลขพัสดุ", key: "trackingNumber", width: 22 },
    { header: "วันเวลาที่จัดส่ง", key: "shippedAt", width: 18 },
  ];

  const shippingRows = rows.filter(
    (row) =>
      row.deliveryMethod === "shipping" &&
      row.status !== "rejected" &&
      row.status !== "cancelled"
  );
  for (const row of shippingRows) {
    shipping.addRow({
      orderNumber: row.orderNumber,
      paymentStatus: STATUS_LABELS[row.status],
      shippingStatus: shippingStatusLabel(row),
      recipientName: row.recipientName ?? "",
      recipientPhone: row.recipientPhone ?? "",
      shippingAddress: row.shippingAddress ?? "",
      shippingPostalCode: row.shippingPostalCode ?? "",
      size: row.size,
      quantity: row.quantity,
      trackingNumber: row.trackingNumber ?? "",
      shippedAt: row.shippedAt ? formatThaiDateTime(row.shippedAt) : "",
    });
  }

  styleHeader(shipping);
  shipping.autoFilter = {
    from: { row: 1, column: 1 },
    to: { row: 1, column: shipping.columnCount },
  };

  return workbook.xlsx.writeBuffer();
}
