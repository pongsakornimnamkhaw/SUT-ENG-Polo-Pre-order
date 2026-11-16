// ข้อมูลสินค้าที่ใช้ร่วมกันทั้งหน้าเว็บและเซิร์ฟเวอร์
// เซิร์ฟเวอร์คำนวณยอดเงินจากค่าในไฟล์นี้เสมอ (ไม่เชื่อยอดที่ส่งมาจากหน้าเว็บ)

/** ราคาต่อตัว (บาท) */
export const UNIT_PRICE = 350;

export const SIZES = ["S", "M", "L", "XL", "2XL", "3XL"] as const;
export type ShirtSize = (typeof SIZES)[number];

export const MIN_QUANTITY = 1;
export const MAX_QUANTITY = 10;

/** รหัสธนาคาร (ชื่อแต่ละภาษาอยู่ใน messages ที่ SlipPage.banks.<รหัส>) */
export const BANK_CODES = ["kbank", "scb", "bbl", "ktb", "bay", "ttb", "gsb", "other"] as const;

/** ไฟล์สลิปที่รับได้ และขนาดสูงสุด 5 MB */
export const SLIP_TYPES = ["image/jpeg", "image/png", "application/pdf"];
export const SLIP_MAX_BYTES = 5 * 1024 * 1024;

/** ความยาวสูงสุดของเหตุผลที่แอดมินปฏิเสธสลิป */
export const MAX_REJECTION_REASON_LENGTH = 500;

/** เลข 1 → "ENG-000001" */
export function formatOrderNumber(n: number | string) {
  return `ENG-${String(n).padStart(6, "0")}`;
}
