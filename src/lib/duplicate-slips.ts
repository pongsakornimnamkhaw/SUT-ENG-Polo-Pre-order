// หาสลิปที่ "หน้าตาซ้ำกัน" ข้ามคำสั่งซื้อ: วันเวลาโอน (ถึงนาที) + ยอดเงิน + ธนาคาร ตรงกันทุกอย่าง
// ใช้เตือนแอดมินว่าอาจมีคนเอาสลิปใบเดียวกันมาส่งหลายคำสั่งซื้อ (ไม่ได้ปฏิเสธอัตโนมัติ เพราะอาจบังเอิญตรงกันจริง)

export type SlipForDuplicateCheck = {
  orderNumber: string;
  transferredAt: Date;
  amount: number | string;
  bankCode: string;
};

function slipKey(slip: SlipForDuplicateCheck) {
  const minute = Math.floor(slip.transferredAt.getTime() / 60_000);
  return `${minute}|${Number(slip.amount).toFixed(2)}|${slip.bankCode}`;
}

/**
 * คืน Map: เลขคำสั่งซื้อ → เลขคำสั่งซื้ออื่นที่มีสลิปหน้าตาเดียวกัน
 * คำสั่งซื้อที่ไม่ซ้ำกับใครจะไม่อยู่ใน Map
 */
export function findDuplicateSlips(slips: SlipForDuplicateCheck[]): Map<string, string[]> {
  const byKey = new Map<string, Set<string>>();
  for (const slip of slips) {
    const key = slipKey(slip);
    const set = byKey.get(key) ?? new Set<string>();
    set.add(slip.orderNumber);
    byKey.set(key, set);
  }

  const result = new Map<string, string[]>();
  for (const orderNumbers of byKey.values()) {
    if (orderNumbers.size < 2) continue;
    for (const orderNumber of orderNumbers) {
      const others = [...orderNumbers].filter((n) => n !== orderNumber);
      const existing = result.get(orderNumber) ?? [];
      result.set(orderNumber, [...new Set([...existing, ...others])].sort());
    }
  }
  return result;
}
