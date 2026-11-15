// สร้าง QR พร้อมเพย์ตามยอดของคำสั่งซื้อ
// ใส่ยอดเงินไว้ใน QR (Dynamic QR) แอปธนาคารที่สแกนจะขึ้นยอดนี้ให้
import "server-only";
import generatePayload from "promptpay-qr";
import QRCode from "qrcode";

function digitsOnly(id: string) {
  return id.replace(/[^0-9]/g, "");
}

/** เบอร์มือถือ 10 หลัก หรือเลขประจำตัวผู้เสียภาษี/บัตรประชาชน 13 หลัก */
export function isValidPromptPayId(id: string): boolean {
  const digits = digitsOnly(id);
  return digits.length === 10 || digits.length === 13;
}

/** ข้อความในรูป QR ตามมาตรฐาน EMVCo ของพร้อมเพย์ */
export function buildPromptPayPayload(promptPayId: string, amount: number): string {
  if (!isValidPromptPayId(promptPayId)) {
    throw new Error("PROMPTPAY_ID ต้องเป็นเบอร์มือถือ 10 หลัก หรือเลขประจำตัว 13 หลัก");
  }
  if (!Number.isFinite(amount) || amount <= 0) {
    throw new RangeError("ยอดเงินต้องมากกว่า 0");
  }
  return generatePayload(digitsOnly(promptPayId), { amount });
}

/** รูป QR เป็น PNG แบบ data URL ใส่ใน <img> หรือให้ดาวน์โหลดได้ทันที */
export async function createPromptPayQrDataUrl(promptPayId: string, amount: number): Promise<string> {
  const payload = buildPromptPayPayload(promptPayId, amount);
  // width 344 = 2 เท่าของกรอบ 172px บนหน้าเว็บ ให้คมบนจอความละเอียดสูง
  return QRCode.toDataURL(payload, { margin: 1, width: 344, errorCorrectionLevel: "M" });
}
