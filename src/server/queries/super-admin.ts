// ดึงข้อมูลสำหรับหน้า super admin (รายชื่อแอดมิน ประวัติการทำงาน และคำสั่งซื้อสำหรับแก้ไข)
import "server-only";
import { desc, eq, sql } from "drizzle-orm";
import { getDb, schema } from "@/server/db";
import { requireSuperAdmin } from "@/server/auth/session";
import type { AdminAction, AdminLogDetails, Order } from "@/server/db/schema";
import type { AdminScope } from "@/lib/permissions";
import { getOrderWindow } from "@/server/services/order-window";
import type { OrderWindow } from "@/lib/order-window";

/** จำนวนประวัติล่าสุดที่โหลดมาแสดง (กรองและค้นหาต่อในหน้าเว็บ) */
export const ADMIN_LOG_LIMIT = 500;

export type AdminAccountRow = {
  id: string;
  fullName: string;
  email: string;
  adminScope: AdminScope | null;
  isSuperAdmin: boolean;
  createdAtIso: string;
  /** จำนวนรายการที่แอดมินคนนี้เคยทำ */
  logCount: number;
  lastActiveIso: string | null;
};

export type AdminLogRow = {
  id: string;
  adminId: string;
  adminName: string;
  action: AdminAction;
  orderNumber: string | null;
  details: AdminLogDetails;
  createdAtIso: string;
};

export type EditableOrderRow = {
  id: string;
  orderNumber: string;
  studentName: string;
  studentId: string | null;
  size: Order["size"];
  quantity: number;
  unitPrice: number;
  totalAmount: number;
  status: Order["status"];
  rejectionReason: string | null;
  pickedUp: boolean;
  updatedAtIso: string;
};

export type SuperAdminData = {
  admins: AdminAccountRow[];
  logs: AdminLogRow[];
  orders: EditableOrderRow[];
  orderWindow: OrderWindow;
};

export async function getSuperAdminData(): Promise<SuperAdminData> {
  await requireSuperAdmin();
  const db = await getDb();
  const { users, adminLogs, orders } = schema;

  const [admins, logs, orderRows, orderWindow] = await Promise.all([
    db
      .select({
        id: users.id,
        fullName: users.fullName,
        email: users.email,
        adminScope: users.adminScope,
        isSuperAdmin: users.isSuperAdmin,
        createdAt: users.createdAt,
        // เขียนชื่อตารางกำกับเอง: query ที่มีตารางเดียว drizzle จะตัดชื่อตารางออกจาก ${users.id}
        // ทำให้ "id" ในวงเล็บย่อยไปหมายถึง admin_logs.id แทน users.id
        logCount: sql<number>`(select count(*)::int from "admin_logs" l where l."admin_id" = "users"."id")`,
        lastActive: sql<Date | null>`(select max(l."created_at") from "admin_logs" l where l."admin_id" = "users"."id")`,
      })
      .from(users)
      .where(eq(users.role, "admin"))
      .orderBy(desc(users.isSuperAdmin), users.fullName),
    db
      .select({
        id: adminLogs.id,
        adminId: adminLogs.adminId,
        adminName: adminLogs.adminName,
        currentName: users.fullName,
        action: adminLogs.action,
        details: adminLogs.details,
        createdAt: adminLogs.createdAt,
      })
      .from(adminLogs)
      .innerJoin(users, eq(users.id, adminLogs.adminId))
      .orderBy(desc(adminLogs.createdAt), desc(adminLogs.id))
      .limit(ADMIN_LOG_LIMIT),
    db
      .select({
        id: orders.id,
        orderNumber: orders.orderNumber,
        studentName: users.fullName,
        studentId: users.studentId,
        size: orders.size,
        quantity: orders.quantity,
        unitPrice: orders.unitPrice,
        totalAmount: orders.totalAmount,
        status: orders.status,
        rejectionReason: orders.rejectionReason,
        pickedUpAt: orders.pickedUpAt,
        updatedAt: orders.updatedAt,
      })
      .from(orders)
      .innerJoin(users, eq(users.id, orders.userId))
      .orderBy(desc(orders.orderNumber)),
    getOrderWindow(db),
  ]);

  // ค่าวันที่จาก sql`` อาจมาเป็น string (ขึ้นกับ driver) จึงแปลงผ่าน new Date() ก่อนเสมอ
  const toIso = (value: Date | string | null) => (value ? new Date(value).toISOString() : null);

  return {
    admins: admins.map((a) => ({
      id: a.id,
      fullName: a.fullName,
      email: a.email,
      adminScope: a.adminScope,
      isSuperAdmin: a.isSuperAdmin,
      createdAtIso: a.createdAt.toISOString(),
      logCount: Number(a.logCount) || 0,
      lastActiveIso: toIso(a.lastActive),
    })),
    logs: logs.map((log) => ({
      id: log.id,
      adminId: log.adminId,
      // ใช้ชื่อ ณ ตอนทำรายการ (แถวเก่าที่ไม่มีสำเนาชื่อ ใช้ชื่อปัจจุบันแทน)
      adminName: log.adminName ?? log.currentName,
      action: log.action,
      orderNumber: log.details.orderNumber ?? null,
      details: log.details,
      createdAtIso: log.createdAt.toISOString(),
    })),
    orders: orderRows.map((o) => ({
      id: o.id,
      orderNumber: o.orderNumber,
      studentName: o.studentName,
      studentId: o.studentId,
      size: o.size,
      quantity: o.quantity,
      unitPrice: o.unitPrice,
      totalAmount: o.totalAmount,
      status: o.status,
      rejectionReason: o.rejectionReason,
      pickedUp: o.pickedUpAt !== null,
      updatedAtIso: o.updatedAt.toISOString(),
    })),
    orderWindow,
  };
}
