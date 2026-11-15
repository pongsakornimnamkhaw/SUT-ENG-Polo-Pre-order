// บันทึกประวัติการทำงานของแอดมินลงตาราง admin_logs
import "server-only";
import type { Database } from "@/server/db";
import { adminLogs, type AdminAction, type AdminLogDetails } from "@/server/db/schema";

/**
 * ส่ง db หรือ tx (ตัวที่ได้ใน db.transaction(async (tx) => ...)) ก็ได้
 * ส่ง tx เมื่อต้องการให้บันทึกประวัติพร้อมกับการแก้ข้อมูล (สำเร็จทั้งคู่ หรือไม่บันทึกเลย)
 */
export type DbWriter = Pick<Database, "insert">;

export type AdminLogEntry = {
  /** id ของแอดมินที่ล็อกอินอยู่ (จาก requireAdmin()) */
  adminId: string;
  /** ชื่อแอดมินตอนนี้ (จาก requireAdmin().fullName) เก็บเป็นสำเนาลงประวัติ */
  adminName: string;
  action: AdminAction;
  orderId?: string | null;
  details?: AdminLogDetails;
};

/** เขียนประวัติ 1 แถว — ถ้าเขียนไม่สำเร็จจะ throw (ให้ transaction ที่ครอบอยู่ยกเลิกทั้งหมด) */
export async function writeAdminLog(db: DbWriter, entry: AdminLogEntry): Promise<void> {
  await db.insert(adminLogs).values({
    adminId: entry.adminId,
    adminName: entry.adminName,
    action: entry.action,
    orderId: entry.orderId ?? null,
    details: entry.details ?? {},
  });
}
