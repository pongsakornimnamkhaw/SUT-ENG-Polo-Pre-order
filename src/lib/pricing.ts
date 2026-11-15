// ราคาและกติกาการสั่งเสื้อ ใช้ร่วมกันทั้งหน้าเว็บและฝั่งเซิร์ฟเวอร์ (แก้ราคาที่นี่ที่เดียว)
export const UNIT_PRICE = 350;
export const SIZES = ["S", "M", "L", "XL", "2XL", "3XL"] as const;
export type Size = (typeof SIZES)[number];
export const MIN_QUANTITY = 1;
export const MAX_QUANTITY = 10;

export function isValidSize(value: string): value is Size {
  return (SIZES as readonly string[]).includes(value);
}

export function isValidQuantity(value: number): boolean {
  return Number.isInteger(value) && value >= MIN_QUANTITY && value <= MAX_QUANTITY;
}

/** ยอดรวม (บาท) ของเสื้อ quantity ตัว */
export function calculateTotal(quantity: number): number {
  if (!isValidQuantity(quantity)) {
    throw new RangeError(`จำนวนต้องเป็นจำนวนเต็ม ${MIN_QUANTITY}–${MAX_QUANTITY}`);
  }
  return UNIT_PRICE * quantity;
}
