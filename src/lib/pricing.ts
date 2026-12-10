// ราคาและกติกาการสั่งเสื้อ ใช้ร่วมกันทั้งหน้าเว็บและฝั่งเซิร์ฟเวอร์ (แก้ราคา ค่าจัดส่ง และตารางไซซ์ที่นี่ที่เดียว)
export const UNIT_PRICE = 300;
/** ค่าจัดส่งพัสดุแบบเหมาจ่ายต่อคำสั่งซื้อ (บาท) — แก้ไขราคาค่าจัดส่งในอนาคตได้ที่ตัวแปรนี้ที่เดียว */
export const SHIPPING_FEE = 50;

export const SIZES = ["XS", "S", "M", "L", "XL", "2XL", "3XL", "4XL", "5XL", "6XL"] as const;
export type Size = (typeof SIZES)[number];

export const DELIVERY_METHODS = ["pickup", "shipping"] as const;
export type DeliveryMethod = (typeof DELIVERY_METHODS)[number];

export interface SizeChartRow {
  size: Size;
  chest: number;
  length: number;
}

/** ตารางไซซ์ (นิ้ว): รอบอก และความยาวเสื้อ */
export const SIZE_CHART: readonly SizeChartRow[] = [
  { size: "XS", chest: 36, length: 25 },
  { size: "S", chest: 38, length: 26 },
  { size: "M", chest: 40, length: 27 },
  { size: "L", chest: 42, length: 28 },
  { size: "XL", chest: 44, length: 29 },
  { size: "2XL", chest: 46, length: 30 },
  { size: "3XL", chest: 48, length: 30 },
  { size: "4XL", chest: 50, length: 30 },
  { size: "5XL", chest: 52, length: 31 },
  { size: "6XL", chest: 56, length: 31 },
];

export const MIN_QUANTITY = 1;
export const MAX_QUANTITY = 10;

export function isValidSize(value: string): value is Size {
  return (SIZES as readonly string[]).includes(value);
}

export function isValidDeliveryMethod(value: string): value is DeliveryMethod {
  return (DELIVERY_METHODS as readonly string[]).includes(value);
}

/** ค่าจัดส่ง (บาท) ตามวิธีรับเสื้อ */
export function getShippingFee(deliveryMethod: DeliveryMethod = "pickup"): number {
  return deliveryMethod === "shipping" ? SHIPPING_FEE : 0;
}

/** แยกไซซ์และจำนวนจากข้อความ เช่น "M×1", "2XL×2", "4XL×3" */
export function parseSizeQuantityText(sizeText: string): { size: Size; quantity: number } | null {
  const match = sizeText.trim().match(/^([A-Za-z0-9]+)\s*[×xX*]\s*(\d+)$/);
  if (!match) return null;
  const normalized = match[1].toUpperCase();
  if (!isValidSize(normalized)) return null;
  return { size: normalized, quantity: parseInt(match[2], 10) || 1 };
}

export function isValidQuantity(value: number): boolean {
  return Number.isInteger(value) && value >= MIN_QUANTITY && value <= MAX_QUANTITY;
}

/** ยอดค่าเสื้ออย่างเดียว (บาท) ไม่รวมค่าจัดส่ง */
export function calculateSubtotal(quantity: number): number {
  if (!isValidQuantity(quantity)) {
    throw new RangeError(`จำนวนต้องเป็นจำนวนเต็ม ${MIN_QUANTITY}–${MAX_QUANTITY}`);
  }
  return UNIT_PRICE * quantity;
}

/** ยอดรวมสุทธิ (บาท) = (ราคาเสื้อ × จำนวน) + ค่าจัดส่ง */
export function calculateTotal(quantity: number, deliveryMethod: DeliveryMethod = "pickup"): number {
  return calculateSubtotal(quantity) + getShippingFee(deliveryMethod);
}
