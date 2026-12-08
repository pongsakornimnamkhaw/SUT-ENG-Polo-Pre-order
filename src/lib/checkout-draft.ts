// เก็บข้อมูลคำสั่งซื้อชั่วคราวใน sessionStorage ระหว่างขั้นตอน เลือกไซซ์ → ชำระเงิน → อัปโหลดสลิป
// เพื่อไม่ให้ส่งข้อมูลส่วนบุคคล (ชื่อ เบอร์โทร ที่อยู่บ้าน) ไปใน URL query string
import { isValidDeliveryMethod, isValidQuantity, isValidSize, type DeliveryMethod, type Size } from "./pricing";
import type { ShippingAddressInput } from "./shipping";

export type CheckoutDraft = {
  size: Size;
  quantity: number;
  deliveryMethod: DeliveryMethod;
  shipping: ShippingAddressInput | null;
};

function draftKey(orderNumber: string) {
  return `polo_checkout_draft:${orderNumber}`;
}

export function saveCheckoutDraft(orderNumber: string, draft: CheckoutDraft): void {
  if (typeof window === "undefined") return;
  try {
    window.sessionStorage.setItem(draftKey(orderNumber), JSON.stringify(draft));
  } catch {
    // เพิกเฉยกรณีโหมดส่วนตัวที่บล็อก sessionStorage (หน้าอัปโหลดสลิปมีฟอร์มกรอกสำรอง)
  }
}

export function loadCheckoutDraft(orderNumber: string): CheckoutDraft | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.sessionStorage.getItem(draftKey(orderNumber));
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<CheckoutDraft>;
    if (
      typeof parsed.size !== "string" ||
      !isValidSize(parsed.size) ||
      typeof parsed.quantity !== "number" ||
      !isValidQuantity(parsed.quantity) ||
      typeof parsed.deliveryMethod !== "string" ||
      !isValidDeliveryMethod(parsed.deliveryMethod)
    ) {
      return null;
    }
    const shipping =
      parsed.deliveryMethod === "shipping" &&
      parsed.shipping &&
      typeof parsed.shipping === "object"
        ? {
            recipientName: String(parsed.shipping.recipientName ?? ""),
            recipientPhone: String(parsed.shipping.recipientPhone ?? ""),
            shippingAddress: String(parsed.shipping.shippingAddress ?? ""),
            shippingPostalCode: String(parsed.shipping.shippingPostalCode ?? ""),
          }
        : null;
    return {
      size: parsed.size,
      quantity: parsed.quantity,
      deliveryMethod: parsed.deliveryMethod,
      shipping,
    };
  } catch {
    return null;
  }
}

export function clearCheckoutDraft(orderNumber: string): void {
  if (typeof window === "undefined") return;
  try {
    window.sessionStorage.removeItem(draftKey(orderNumber));
  } catch {
    // ignore
  }
}
