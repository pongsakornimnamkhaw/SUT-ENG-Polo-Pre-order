// กติกาและฟังก์ชันตรวจข้อมูลที่อยู่จัดส่งพัสดุ ใช้ร่วมกันทั้งหน้าเว็บและฝั่งเซิร์ฟเวอร์
import { cleanCode } from "./clean-input";

export const MAX_RECIPIENT_NAME_LENGTH = 100;
export const MIN_SHIPPING_ADDRESS_LENGTH = 5;
export const MAX_SHIPPING_ADDRESS_LENGTH = 500;
export const MAX_TRACKING_NUMBER_LENGTH = 100;

export type ShippingAddressInput = {
  recipientName: string;
  recipientPhone: string;
  shippingAddress: string;
  shippingPostalCode: string;
};

export type ShippingFieldErrorKey =
  | "recipientName"
  | "recipientPhone"
  | "shippingAddress"
  | "shippingPostalCode";

export type ShippingValidationResult =
  | { ok: true; data: ShippingAddressInput }
  | { ok: false; fieldErrors: Partial<Record<ShippingFieldErrorKey, true>> };

/** ทำความสะอาดและตรวจข้อมูลผู้รับทั้ง 4 ช่อง */
export function validateShippingFields(raw: Partial<ShippingAddressInput>): ShippingValidationResult {
  const recipientName = String(raw.recipientName ?? "").trim();
  const recipientPhone = cleanCode(String(raw.recipientPhone ?? "")).replace(/[-\s]/g, "");
  const shippingAddress = String(raw.shippingAddress ?? "").trim();
  const shippingPostalCode = cleanCode(String(raw.shippingPostalCode ?? "")).replace(/\s/g, "");

  const fieldErrors: Partial<Record<ShippingFieldErrorKey, true>> = {};

  if (!recipientName || recipientName.length > MAX_RECIPIENT_NAME_LENGTH) {
    fieldErrors.recipientName = true;
  }
  if (!/^0\d{8,9}$/.test(recipientPhone)) {
    fieldErrors.recipientPhone = true;
  }
  if (
    shippingAddress.length < MIN_SHIPPING_ADDRESS_LENGTH ||
    shippingAddress.length > MAX_SHIPPING_ADDRESS_LENGTH
  ) {
    fieldErrors.shippingAddress = true;
  }
  if (!/^\d{5}$/.test(shippingPostalCode)) {
    fieldErrors.shippingPostalCode = true;
  }

  if (Object.keys(fieldErrors).length > 0) {
    return { ok: false, fieldErrors };
  }

  return {
    ok: true,
    data: { recipientName, recipientPhone, shippingAddress, shippingPostalCode },
  };
}

/** รวมข้อมูลผู้รับ ที่อยู่ และรหัสไปรษณีย์เป็นข้อความสำหรับแสดงผลหรือคัดลอก */
export function formatFullShippingAddress(input: {
  recipientName?: string | null;
  recipientPhone?: string | null;
  shippingAddress?: string | null;
  shippingPostalCode?: string | null;
}): string {
  const addr = [input.shippingAddress?.trim(), input.shippingPostalCode?.trim()]
    .filter(Boolean)
    .join(" ");
  const contact = [input.recipientName?.trim(), input.recipientPhone?.trim()]
    .filter(Boolean)
    .join(" · ");
  return [contact, addr].filter(Boolean).join("\n");
}
