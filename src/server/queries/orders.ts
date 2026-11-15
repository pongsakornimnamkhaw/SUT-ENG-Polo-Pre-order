// ดึงข้อมูลคำสั่งซื้อ (ใช้ใน Server Component เท่านั้น — หน้าเว็บฝั่ง client เรียกตรงไม่ได้)
import "server-only";
import { desc, eq, inArray } from "drizzle-orm";
import { getDb, schema } from "@/server/db";
import { requireAdmin, requireUser } from "@/server/auth/session";
import th from "../../../messages/th.json";

// ---------- คำสั่งซื้อของฉัน ----------

/** ข้อมูลที่หน้า "คำสั่งซื้อของฉัน" ใช้ (ส่งข้าม Server → Client ได้ จึงเก็บวันที่เป็นข้อความ ISO) */
export type MyOrder = {
  id: string;
  orderNumber: string;
  statusCode: "pending" | "verified" | "rejected";
  size: string;
  quantity: number;
  /** ยอดรวม (บาท) */
  price: number;
  orderedAt: string;
};

/** คำสั่งซื้อทั้งหมดของผู้ใช้ที่ล็อกอินอยู่ เรียงใหม่ → เก่า */
export async function getMyOrders(): Promise<MyOrder[]> {
  const user = await requireUser();
  const db = await getDb();
  const rows = await db
    .select({
      id: schema.orders.id,
      orderNumber: schema.orders.orderNumber,
      statusCode: schema.orders.status,
      size: schema.orders.size,
      quantity: schema.orders.quantity,
      price: schema.orders.totalAmount,
      createdAt: schema.orders.createdAt,
    })
    .from(schema.orders)
    .where(eq(schema.orders.userId, user.id))
    .orderBy(desc(schema.orders.createdAt));

  return rows.map(({ createdAt, ...row }) => ({ ...row, orderedAt: createdAt.toISOString() }));
}

// ---------- หน้าแอดมิน ----------

/** ข้อมูล 1 แถวในตารางของแอดมิน (รูปแบบเดียวกับ AdminOrderRecord ใน AdminOrderTable.tsx) */
export type AdminOrderRow = {
  id: string;
  orderNumber: string;
  studentName: string;
  studentId: string;
  sizeText: string;
  amount: number;
  enteredAmount?: string;
  transferDateTime?: string;
  bankName?: string;
  isAmountMatched?: boolean;
  hasSlip: boolean;
  slipUrl?: string;
  slipMimeType?: string;
  status: "pending" | "verified" | "rejected";
  statusLabel: string;
};

const thaiDateTime = new Intl.DateTimeFormat("th-TH", {
  timeZone: "Asia/Bangkok",
  day: "2-digit",
  month: "2-digit",
  year: "numeric",
  hour: "2-digit",
  minute: "2-digit",
  hour12: false,
});

/** ทุกคำสั่งซื้อ + ชื่อ/รหัสนักศึกษา + สลิปล่าสุด (ไม่ดึงตัวไฟล์) — เฉพาะแอดมิน */
export async function getAllOrdersForAdmin(): Promise<AdminOrderRow[]> {
  await requireAdmin();
  const db = await getDb();

  const orders = await db
    .select({
      id: schema.orders.id,
      orderNumber: schema.orders.orderNumber,
      size: schema.orders.size,
      quantity: schema.orders.quantity,
      totalAmount: schema.orders.totalAmount,
      status: schema.orders.status,
      studentName: schema.users.fullName,
      studentId: schema.users.studentId,
      email: schema.users.email,
    })
    .from(schema.orders)
    .innerJoin(schema.users, eq(schema.users.id, schema.orders.userId))
    .orderBy(desc(schema.orders.createdAt));

  if (orders.length === 0) return [];

  // สลิปล่าสุดของแต่ละคำสั่งซื้อ (DISTINCT ON = เอาแถวแรกของแต่ละ order_id หลังเรียงใหม่ → เก่า)
  const slips = await db
    .selectDistinctOn([schema.slips.orderId], {
      id: schema.slips.id,
      orderId: schema.slips.orderId,
      transferredAt: schema.slips.transferredAt,
      amount: schema.slips.amount,
      bankCode: schema.slips.bankCode,
      mimeType: schema.slips.mimeType,
    })
    .from(schema.slips)
    .where(inArray(schema.slips.orderId, orders.map((o) => o.id)))
    .orderBy(schema.slips.orderId, desc(schema.slips.createdAt));
  const slipByOrder = new Map(slips.map((s) => [s.orderId, s]));

  const banks = th.SlipPage.banks as Record<string, string>;
  return orders.map((order) => {
    const slip = slipByOrder.get(order.id);
    return {
      id: order.id,
      orderNumber: order.orderNumber,
      studentName: order.studentName,
      studentId: order.studentId ?? order.email,
      sizeText: `${order.size}×${order.quantity}`,
      amount: order.totalAmount,
      enteredAmount: slip?.amount,
      transferDateTime: slip ? thaiDateTime.format(slip.transferredAt) : undefined,
      bankName: slip ? (banks[slip.bankCode] ?? slip.bankCode) : undefined,
      isAmountMatched: slip ? Number(slip.amount) === order.totalAmount : undefined,
      hasSlip: Boolean(slip),
      slipUrl: slip ? `/api/slips/${slip.id}` : undefined,
      slipMimeType: slip?.mimeType,
      status: order.status,
      statusLabel: th.Status[order.status],
    };
  });
}
