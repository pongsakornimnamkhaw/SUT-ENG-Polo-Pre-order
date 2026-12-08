// ข้อมูลสินค้าที่ใช้ร่วมกันทั้งหน้าเว็บและเซิร์ฟเวอร์
// เซิร์ฟเวอร์คำนวณยอดเงินจากค่าในไฟล์นี้เสมอ (ไม่เชื่อยอดที่ส่งมาจากหน้าเว็บ)
import {
  calculateSubtotal,
  calculateTotal,
  DELIVERY_METHODS,
  getShippingFee,
  isValidDeliveryMethod,
  SHIPPING_FEE,
  SIZES,
  UNIT_PRICE,
  type DeliveryMethod,
  type Size,
} from "./pricing";
import {
  MAX_RECIPIENT_NAME_LENGTH,
  MAX_SHIPPING_ADDRESS_LENGTH,
  MAX_TRACKING_NUMBER_LENGTH,
  MIN_SHIPPING_ADDRESS_LENGTH,
} from "./shipping";

/** ราคาต่อตัวและค่าจัดส่ง (บาท) */
export {
  calculateSubtotal,
  calculateTotal,
  DELIVERY_METHODS,
  getShippingFee,
  isValidDeliveryMethod,
  MAX_RECIPIENT_NAME_LENGTH,
  MAX_SHIPPING_ADDRESS_LENGTH,
  MAX_TRACKING_NUMBER_LENGTH,
  MIN_SHIPPING_ADDRESS_LENGTH,
  SHIPPING_FEE,
  SIZES,
  UNIT_PRICE,
};
export type ShirtSize = Size;
export type { DeliveryMethod };

export const MIN_QUANTITY = 1;
export const MAX_QUANTITY = 10;

/** รหัสธนาคาร (ชื่อแต่ละภาษาอยู่ใน messages ที่ SlipPage.banks.<รหัส>) */
export const BANK_CODES = ["kbank", "scb", "bbl", "ktb", "bay", "ttb", "gsb", "other"] as const;

/** ไฟล์สลิปที่รับได้ และขนาดสูงสุด 5 MB */
export const SLIP_TYPES = ["image/jpeg", "image/png", "application/pdf"];
export const SLIP_MAX_BYTES = 5 * 1024 * 1024;

/**
 * ดูชนิดไฟล์จาก "ไบต์แรก ๆ" ของไฟล์จริง (ไม่เชื่อชนิดที่เบราว์เซอร์บอกมา ซึ่งปลอมได้ด้วยการเปลี่ยนนามสกุล)
 * คืนค่า mime type ถ้าเป็น JPG / PNG / PDF, ไม่ใช่ → null
 */
export function detectSlipMimeType(bytes: Uint8Array): "image/jpeg" | "image/png" | "application/pdf" | null {
  const starts = (sig: number[]) => sig.every((b, i) => bytes[i] === b);
  if (starts([0xff, 0xd8, 0xff])) return "image/jpeg";
  if (starts([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])) return "image/png";
  if (starts([0x25, 0x50, 0x44, 0x46, 0x2d])) return "application/pdf"; // "%PDF-"
  return null;
}

/** ความยาวสูงสุดของเหตุผลที่แอดมินปฏิเสธสลิป */
export const MAX_REJECTION_REASON_LENGTH = 500;

/** เลข 1 → "ENG-000001" */
export function formatOrderNumber(n: number | string) {
  return `ENG-${String(n).padStart(6, "0")}`;
}
