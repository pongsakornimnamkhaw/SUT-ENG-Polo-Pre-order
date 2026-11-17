// สร้าง QR ชำระเงินตามยอดของคำสั่งซื้อ (รองรับทั้ง Bill Payment Tag 30 และ PromptPay Tag 29)
// ใส่ยอดเงินไว้ใน QR (Dynamic QR) แอปธนาคารที่สแกนจะล็อกยอดนี้ให้
import "server-only";
import generatePayload from "promptpay-qr";
import QRCode from "qrcode";

const AID_THAI_QR_BILL_PAYMENT = "A000000677010112";
// width 344 = 2 เท่าของกรอบ 172px บนหน้าเว็บ ให้คมบนจอความละเอียดสูง
const QR_CODE_OPTIONS = { margin: 1, width: 344, errorCorrectionLevel: "M" } as const;

function digitsOnly(id: string) {
  return id.replace(/[^0-9]/g, "");
}

function tlv(tag: string, value: string): string {
  return `${tag}${String(value.length).padStart(2, "0")}${value}`;
}

/** คำนวณ Checksum ตามมาตรฐาน EMVCo (CRC-16/CCITT-FALSE: poly 0x1021, init 0xFFFF) */
export function computeEmvCrc16(payloadWithoutCrcValue: string): string {
  let crc = 0xffff;
  for (let i = 0; i < payloadWithoutCrcValue.length; i++) {
    crc ^= payloadWithoutCrcValue.charCodeAt(i) << 8;
    for (let bit = 0; bit < 8; bit++) {
      crc = (crc & 0x8000) !== 0 ? ((crc << 1) ^ 0x1021) & 0xffff : (crc << 1) & 0xffff;
    }
  }
  return crc.toString(16).toUpperCase().padStart(4, "0");
}

/** เบอร์มือถือ 10 หลัก หรือเลขประจำตัวผู้เสียภาษี/บัตรประชาชน 13 หลัก */
export function isValidPromptPayId(id: string): boolean {
  const digits = digitsOnly(id);
  return digits.length === 10 || digits.length === 13;
}

/** Biller ID 15 หลัก (เลขประจำตัวผู้เสียภาษี 13 หลัก + Suffix 2 หลัก) */
export function isValidBillerId(id: string): boolean {
  return /^\d{15}$/.test(digitsOnly(id));
}

/** Reference 1 / 2 ตามมาตรฐาน Thai QR Bill Payment: A-Z, a-z, 0-9 ความยาว 1–20 ตัวอักษร */
export function isValidBillerRef(ref: string): boolean {
  return /^[A-Za-z0-9]{1,20}$/.test(ref.trim());
}

/** แปลงข้อความอ้างอิง (เช่น "ENG-000001") ให้เหลือเฉพาะ A-Z, a-z, 0-9 สูงสุด 20 ตัว */
export function normalizeBillerRef(raw: string): string {
  return raw.replace(/[^A-Za-z0-9]/g, "").slice(0, 20);
}

export interface BillPaymentConfig {
  billerId: string;
  ref1: string;
  ref2?: string;
}

/** ข้อความในรูป QR ตามมาตรฐาน EMVCo ของ Bill Payment (Tag 30) แบบล็อกยอดเงิน */
export function buildBillPaymentPayload(config: BillPaymentConfig, amount: number): string {
  if (!isValidBillerId(config.billerId)) {
    throw new Error("BILLER_ID ต้องเป็นตัวเลข 15 หลัก");
  }
  const ref1 = config.ref1.trim();
  if (!isValidBillerRef(ref1)) {
    throw new Error("BILLER_REF1 ต้องเป็นตัวอักษรภาษาอังกฤษหรือตัวเลข 1–20 ตัว");
  }
  const ref2 = config.ref2?.trim();
  if (ref2 !== undefined && ref2 !== "" && !isValidBillerRef(ref2)) {
    throw new Error("BILLER_REF2 ต้องเป็นตัวอักษรภาษาอังกฤษหรือตัวเลข 1–20 ตัว");
  }
  if (!Number.isFinite(amount) || amount <= 0) {
    throw new RangeError("ยอดเงินต้องมากกว่า 0");
  }

  const merchantInfo = [
    tlv("00", AID_THAI_QR_BILL_PAYMENT),
    tlv("01", digitsOnly(config.billerId)),
    tlv("02", ref1),
    ...(ref2 ? [tlv("03", ref2)] : []),
  ].join("");

  const body = [
    tlv("00", "01"),
    tlv("01", "12"), // Dynamic QR (ล็อกยอดเงิน)
    tlv("30", merchantInfo),
    tlv("53", "764"), // THB
    tlv("54", amount.toFixed(2)),
    tlv("58", "TH"),
  ].join("");

  const dataToCrc = `${body}6304`;
  return `${dataToCrc}${computeEmvCrc16(dataToCrc)}`;
}

/** รูป QR ของ Bill Payment เป็น PNG แบบ data URL */
export async function createBillPaymentQrDataUrl(config: BillPaymentConfig, amount: number): Promise<string> {
  const payload = buildBillPaymentPayload(config, amount);
  return QRCode.toDataURL(payload, QR_CODE_OPTIONS);
}

/** ข้อความในรูป QR ตามมาตรฐาน EMVCo ของพร้อมเพย์ (Tag 29) */
export function buildPromptPayPayload(promptPayId: string, amount: number): string {
  if (!isValidPromptPayId(promptPayId)) {
    throw new Error("PROMPTPAY_ID ต้องเป็นเบอร์มือถือ 10 หลัก หรือเลขประจำตัว 13 หลัก");
  }
  if (!Number.isFinite(amount) || amount <= 0) {
    throw new RangeError("ยอดเงินต้องมากกว่า 0");
  }
  return generatePayload(digitsOnly(promptPayId), { amount });
}

/** รูป QR พร้อมเพย์เป็น PNG แบบ data URL ใส่ใน <img> หรือให้ดาวน์โหลดได้ทันที */
export async function createPromptPayQrDataUrl(promptPayId: string, amount: number): Promise<string> {
  const payload = buildPromptPayPayload(promptPayId, amount);
  return QRCode.toDataURL(payload, QR_CODE_OPTIONS);
}
