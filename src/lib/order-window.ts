// ช่วงเปิดรับจอง: ใช้ร่วมกันทั้งหน้าเว็บ (แสดงป้าย/ปิดปุ่ม) และเซิร์ฟเวอร์ (บังคับไม่ให้สร้างคำสั่งซื้อนอกช่วง)

export type OrderWindow = {
  /** วันเวลาเปิดรับจอง (ISO) — null = เปิดได้ตั้งแต่ตอนนี้ */
  opensAt: string | null;
  /** วันเวลาปิดรับจอง (ISO) — null = ยังไม่กำหนดวันปิด */
  closesAt: string | null;
};

/** open = สั่งได้, upcoming = ยังไม่ถึงวันเปิด, closed = เลยวันปิดแล้ว */
export type OrderWindowState = "open" | "upcoming" | "closed";

export function getOrderWindowState(window: OrderWindow, now: Date = new Date()): OrderWindowState {
  const t = now.getTime();
  if (window.opensAt && t < new Date(window.opensAt).getTime()) return "upcoming";
  if (window.closesAt && t >= new Date(window.closesAt).getTime()) return "closed";
  return "open";
}

/**
 * แปลงค่าจากช่อง <input type="datetime-local"> ("2026-11-20T09:00") เป็น Date ตามเวลาประเทศไทย
 * ค่าว่าง → null, รูปแบบผิด → undefined
 */
export function parseBangkokDateTimeLocal(value: string): Date | null | undefined {
  const trimmed = value.trim();
  if (!trimmed) return null;
  if (!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(trimmed)) return undefined;
  const date = new Date(`${trimmed}:00+07:00`);
  return Number.isNaN(date.getTime()) ? undefined : date;
}

/** แปลง Date/ISO เป็นค่าสำหรับ <input type="datetime-local"> ตามเวลาประเทศไทย */
export function toBangkokDateTimeLocal(iso: string | null): string {
  if (!iso) return "";
  const shifted = new Date(new Date(iso).getTime() + 7 * 60 * 60 * 1000);
  return shifted.toISOString().slice(0, 16);
}
