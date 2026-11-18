// สร้างไฟล์ Excel ของคำสั่งซื้อ (ไม่ยุ่งกับฐานข้อมูล รับข้อมูลที่ดึงมาแล้วจาก order-export.ts)
import "server-only";
import ExcelJS from "exceljs";
import { SIZES, type Size } from "@/lib/pricing";
import type { Order } from "@/server/db/schema";
import th from "../../../messages/th.json";

/** ข้อมูล 1 แถวในไฟล์ Excel (1 คำสั่งซื้อ + สลิปล่าสุด) */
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
  totalAmount: number;
  status: Order["status"];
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

/** จำนวนเสื้อแยกตามไซซ์ (ไม่นับคำสั่งซื้อที่ข้อมูลไม่ถูกต้อง) ใช้สั่งผลิต */
export function summarizeBySize(rows: OrderExportRow[]): { size: Size; quantity: number }[] {
  return SIZES.map((size) => ({
    size,
    quantity: rows
      .filter((row) => row.status !== "rejected" && row.size === size)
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

/** สร้างไฟล์ Excel 2 ชีต: "คำสั่งซื้อ" และ "สรุปตามไซซ์" */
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
    { header: "ยอดรวม (บาท)", key: "totalAmount", width: 14, style: { numFmt: "#,##0" } },
    { header: "สถานะ", key: "status", width: 18 },
    { header: "วันเวลาที่โอน", key: "transferredAt", width: 18 },
    { header: "ยอดที่โอน (บาท)", key: "slipAmount", width: 16, style: { numFmt: "#,##0.00" } },
    { header: "ธนาคาร", key: "bank", width: 16 },
    { header: "ยอดโอนตรงกัน", key: "amountMatched", width: 14 },
  ];

  for (const row of rows) {
    const slip = row.slip;
    orders.addRow({
      orderNumber: row.orderNumber,
      createdAt: formatThaiDateTime(row.createdAt),
      // ใส่เป็นข้อความ เพื่อไม่ให้ Excel ตัดเลข 0 หน้าเบอร์โทรทิ้ง
      studentId: row.studentId ?? "",
      fullName: row.fullName,
      email: row.email,
      phone: row.phone ?? "",
      size: row.size,
      quantity: row.quantity,
      unitPrice: row.unitPrice,
      totalAmount: row.totalAmount,
      status: STATUS_LABELS[row.status],
      transferredAt: slip ? formatThaiDateTime(slip.transferredAt) : "",
      slipAmount: slip ? slip.amount : "",
      bank: slip ? (BANK_LABELS[slip.bankCode] ?? slip.bankCode) : "",
      amountMatched: slip ? (slip.amount === row.totalAmount ? "ตรง" : "ไม่ตรง") : "",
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

  return workbook.xlsx.writeBuffer();
}
