// ดึงข้อมูลคำสั่งซื้อ (ใช้ใน Server Component เท่านั้น — หน้าเว็บฝั่ง client เรียกตรงไม่ได้)
import "server-only";
import { desc, eq, inArray } from "drizzle-orm";
import { getDb, schema } from "@/server/db";
import { requireAdmin, requireUser } from "@/server/auth/session";
import type { AdminOrderHistoryItem } from "@/components/AdminOrderTable";
import th from "../../../messages/th.json";
import { findDuplicateSlips } from "@/lib/duplicate-slips";

// ---------- คำสั่งซื้อของฉัน ----------

/** สลิปที่ผู้ใช้ส่ง (ไม่รวมตัวไฟล์ — เปิดดูไฟล์ผ่าน fileUrl) */
export type MySlip = {
  id: string;
  /** วันเวลาที่โอนตามที่ผู้ใช้กรอก */
  transferredAt: string;
  /** ยอดเงินที่ผู้ใช้กรอก (บาท) */
  amount: number;
  bankCode: string;
  mimeType: string;
  fileUrl: string;
  /** วันเวลาที่ส่งสลิปเข้าระบบ */
  submittedAt: string;
};

/** ข้อมูลที่หน้า "คำสั่งซื้อของฉัน" ใช้ (ส่งข้าม Server → Client ได้ จึงเก็บวันที่เป็นข้อความ ISO) */
export type MyOrder = {
  id: string;
  orderNumber: string;
  statusCode: schema.Order["status"];
  rejectionReason: string | null;
  size: string;
  quantity: number;
  /** ราคาต่อตัว (บาท) */
  unitPrice: number;
  /** วิธีรับเสื้อ: รับด้วยตนเอง หรือ จัดส่งพัสดุ */
  deliveryMethod: "pickup" | "shipping";
  /** ค่าจัดส่ง (บาท) */
  shippingFee: number;
  /** ยอดรวมสุทธิ (บาท) รวมค่าจัดส่ง */
  price: number;
  recipientName: string | null;
  recipientPhone: string | null;
  shippingAddress: string | null;
  shippingPostalCode: string | null;
  trackingNumber: string | null;
  pickedUpAt: string | null;
  shippedAt: string | null;
  orderedAt: string;
  /** สลิปของคำสั่งซื้อนี้ ใหม่ → เก่า (ส่งใหม่หลัง "ข้อมูลไม่ถูกต้อง" จะมีมากกว่า 1 ใบ) */
  slips: MySlip[];
};

/** คำสั่งซื้อทั้งหมดของผู้ใช้ที่ล็อกอินอยู่ พร้อมรายละเอียดสลิป เรียงใหม่ → เก่า */
export async function getMyOrders(): Promise<MyOrder[]> {
  const user = await requireUser();
  const db = await getDb();
  const rows = await db
    .select({
      id: schema.orders.id,
      orderNumber: schema.orders.orderNumber,
      statusCode: schema.orders.status,
      rejectionReason: schema.orders.rejectionReason,
      size: schema.orders.size,
      quantity: schema.orders.quantity,
      unitPrice: schema.orders.unitPrice,
      deliveryMethod: schema.orders.deliveryMethod,
      shippingFee: schema.orders.shippingFee,
      price: schema.orders.totalAmount,
      recipientName: schema.orders.recipientName,
      recipientPhone: schema.orders.recipientPhone,
      shippingAddress: schema.orders.shippingAddress,
      shippingPostalCode: schema.orders.shippingPostalCode,
      trackingNumber: schema.orders.trackingNumber,
      pickedUpAt: schema.orders.pickedUpAt,
      shippedAt: schema.orders.shippedAt,
      createdAt: schema.orders.createdAt,
    })
    .from(schema.orders)
    .where(eq(schema.orders.userId, user.id))
    .orderBy(desc(schema.orders.createdAt));
  if (rows.length === 0) return [];

  // สลิปของทุกคำสั่งซื้อข้างบน (ไม่ดึงตัวไฟล์ เพราะใหญ่ — รูปเปิดผ่าน /api/slips/<id>)
  const slips = await db
    .select({
      id: schema.slips.id,
      orderId: schema.slips.orderId,
      transferredAt: schema.slips.transferredAt,
      amount: schema.slips.amount,
      bankCode: schema.slips.bankCode,
      mimeType: schema.slips.mimeType,
      createdAt: schema.slips.createdAt,
    })
    .from(schema.slips)
    .where(inArray(schema.slips.orderId, rows.map((row) => row.id)))
    .orderBy(desc(schema.slips.createdAt), desc(schema.slips.id));

  return rows.map(({ createdAt, pickedUpAt, shippedAt, ...row }) => ({
    ...row,
    pickedUpAt: pickedUpAt ? pickedUpAt.toISOString() : null,
    shippedAt: shippedAt ? shippedAt.toISOString() : null,
    orderedAt: createdAt.toISOString(),
    slips: slips
      .filter((slip) => slip.orderId === row.id)
      .map((slip) => ({
        id: slip.id,
        transferredAt: slip.transferredAt.toISOString(),
        amount: Number(slip.amount),
        bankCode: slip.bankCode,
        mimeType: slip.mimeType,
        fileUrl: `/api/slips/${slip.id}`,
        submittedAt: slip.createdAt.toISOString(),
      })),
  }));
}

// ---------- หน้าแอดมิน ----------

/** ข้อมูล 1 แถวในตารางของแอดมิน (รูปแบบเดียวกับ AdminOrderRecord ใน AdminOrderTable.tsx) */
export type AdminOrderRow = {
  id: string;
  orderNumber: string;
  studentName: string;
  studentId: string;
  studentEmail?: string;
  /** true = บุคคลภายนอก (ไม่มีรหัสนักศึกษาในระบบ) */
  isExternal?: boolean;
  size?: schema.Order["size"];
  quantity?: number;
  sizeText: string;
  unitPrice?: number;
  deliveryMethod: "pickup" | "shipping";
  shippingFee: number;
  recipientName?: string | null;
  recipientPhone?: string | null;
  shippingAddress?: string | null;
  shippingPostalCode?: string | null;
  trackingNumber?: string | null;
  amount: number;
  enteredAmount?: string;
  transferDateTime?: string;
  bankName?: string;
  isAmountMatched?: boolean;
  hasSlip: boolean;
  latestSlipId?: string;
  slipUrl?: string;
  slipMimeType?: string;
  status: schema.Order["status"];
  statusLabel: string;
  rejectionReason?: string | null;
  history?: AdminOrderHistoryItem[];
  updatedAtText?: string;
  pickedUpAtIso?: string | null;
  pickedUpTimeText?: string;
  pickedUpDateTimeText?: string;
  shippedAtIso?: string | null;
  shippedTimeText?: string;
  shippedDateTimeText?: string;
  /** คำสั่งซื้ออื่นที่สลิปล่าสุดหน้าตาเหมือนกัน (วันเวลา ยอด ธนาคาร ตรงกัน) — ใช้เตือนแอดมิน */
  duplicateSlipOrderNumbers?: string[];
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

const thaiTimeOnly = new Intl.DateTimeFormat("th-TH", {
  timeZone: "Asia/Bangkok",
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
      unitPrice: schema.orders.unitPrice,
      deliveryMethod: schema.orders.deliveryMethod,
      shippingFee: schema.orders.shippingFee,
      totalAmount: schema.orders.totalAmount,
      status: schema.orders.status,
      rejectionReason: schema.orders.rejectionReason,
      recipientName: schema.orders.recipientName,
      recipientPhone: schema.orders.recipientPhone,
      shippingAddress: schema.orders.shippingAddress,
      shippingPostalCode: schema.orders.shippingPostalCode,
      trackingNumber: schema.orders.trackingNumber,
      pickedUpAt: schema.orders.pickedUpAt,
      shippedAt: schema.orders.shippedAt,
      updatedAt: schema.orders.updatedAt,
      studentName: schema.users.fullName,
      studentId: schema.users.studentId,
      email: schema.users.email,
    })
    .from(schema.orders)
    .innerJoin(schema.users, eq(schema.users.id, schema.orders.userId))
    .orderBy(desc(schema.orders.createdAt));

  if (orders.length === 0) return [];

  const orderIds = orders.map((o) => o.id);

  // ดึงสลิปทั้งหมด (ไม่ดึงตัวไฟล์) และประวัติการดำเนินการของแอดมินพร้อมกัน เพื่อสร้าง Timeline ของแต่ละคำสั่งซื้อ
  const [slips, logs] = await Promise.all([
    db
      .select({
        id: schema.slips.id,
        orderId: schema.slips.orderId,
        transferredAt: schema.slips.transferredAt,
        amount: schema.slips.amount,
        bankCode: schema.slips.bankCode,
        mimeType: schema.slips.mimeType,
        createdAt: schema.slips.createdAt,
      })
      .from(schema.slips)
      .where(inArray(schema.slips.orderId, orderIds))
      .orderBy(desc(schema.slips.createdAt), desc(schema.slips.id)),
    db
      .select({
        id: schema.adminLogs.id,
        orderId: schema.adminLogs.orderId,
        adminName: schema.adminLogs.adminName,
        action: schema.adminLogs.action,
        details: schema.adminLogs.details,
        createdAt: schema.adminLogs.createdAt,
      })
      .from(schema.adminLogs)
      .where(inArray(schema.adminLogs.orderId, orderIds))
      .orderBy(desc(schema.adminLogs.createdAt), desc(schema.adminLogs.id)),
  ]);

  const slipsByOrder = new Map<string, (typeof slips)[number][]>();
  for (const s of slips) {
    const list = slipsByOrder.get(s.orderId) ?? [];
    list.push(s);
    slipsByOrder.set(s.orderId, list);
  }

  const logsByOrder = new Map<string, (typeof logs)[number][]>();
  for (const l of logs) {
    if (!l.orderId) continue;
    const list = logsByOrder.get(l.orderId) ?? [];
    list.push(l);
    logsByOrder.set(l.orderId, list);
  }

  const banks = th.SlipPage.banks as Record<string, string>;

  // เทียบสลิปล่าสุดของทุกคำสั่งซื้อ (ไม่นับที่ยกเลิกแล้ว) หาใบที่หน้าตาซ้ำกัน
  const orderNumberById = new Map(orders.map((o) => [o.id, o.orderNumber]));
  const latestSlips = orders.flatMap((o) => {
    const latest = o.status === "cancelled" ? undefined : slipsByOrder.get(o.id)?.[0];
    return latest ? [{ orderNumber: orderNumberById.get(o.id)!, transferredAt: latest.transferredAt, amount: latest.amount, bankCode: latest.bankCode }] : [];
  });
  const duplicates = findDuplicateSlips(latestSlips);
  return orders.map((order) => {
    const orderSlips = slipsByOrder.get(order.id) ?? [];
    const orderLogs = logsByOrder.get(order.id) ?? [];
    const slip = orderSlips[0];

    const slipHistory: AdminOrderHistoryItem[] = orderSlips.map((s, idx) => {
      const numAmount = Number(s.amount);
      const amountText = Number.isNaN(numAmount)
        ? `${s.amount} บาท`
        : `${numAmount.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })} บาท`;
      return {
        id: `slip-${s.id}`,
        kind: "slip",
        createdAtText: thaiDateTime.format(s.createdAt),
        timestampMs: s.createdAt.getTime(),
        amountText,
        bankName: banks[s.bankCode] ?? s.bankCode,
        transferDateTime: thaiDateTime.format(s.transferredAt),
        slipUrl: `/api/slips/${s.id}`,
        slipMimeType: s.mimeType,
        isLatest: idx === 0,
      };
    });

    // ประวัติที่เกี่ยวกับคำสั่งซื้อเท่านั้น (การสร้าง/ถอนสิทธิ์แอดมินไม่มี orderId อยู่แล้ว แต่กรองไว้ให้ชนิดข้อมูลถูกต้อง)
    const adminHistory: AdminOrderHistoryItem[] = orderLogs.flatMap((l) =>
      l.action === "order_status_changed" ||
      l.action === "order_picked_up" ||
      l.action === "order_shipped" ||
      l.action === "order_edited"
        ? [
            {
              id: `admin-${l.id}`,
              kind: "admin" as const,
              createdAtText: thaiDateTime.format(l.createdAt),
              timestampMs: l.createdAt.getTime(),
              adminName: l.adminName ?? "เจ้าหน้าที่",
              action: l.action,
              fromStatus: l.details.from,
              toStatus: l.details.to,
              pickedUp: l.details.pickedUp,
              shipped: l.details.shipped,
              trackingNumber: l.details.trackingNumber,
            },
          ]
        : []
    );

    const history = [...slipHistory, ...adminHistory].sort((a, b) => b.timestampMs - a.timestampMs);

    return {
      id: order.id,
      orderNumber: order.orderNumber,
      studentName: order.studentName,
      studentId: order.studentId ?? "บุคคลภายนอก",
      studentEmail: order.email,
      isExternal: order.studentId === null,
      size: order.size,
      quantity: order.quantity,
      sizeText: `${order.size}×${order.quantity}`,
      unitPrice: order.unitPrice,
      deliveryMethod: order.deliveryMethod,
      shippingFee: order.shippingFee,
      recipientName: order.recipientName,
      recipientPhone: order.recipientPhone,
      shippingAddress: order.shippingAddress,
      shippingPostalCode: order.shippingPostalCode,
      trackingNumber: order.trackingNumber,
      amount: order.totalAmount,
      enteredAmount: slip?.amount,
      transferDateTime: slip ? thaiDateTime.format(slip.transferredAt) : undefined,
      bankName: slip ? (banks[slip.bankCode] ?? slip.bankCode) : undefined,
      isAmountMatched: slip ? Number(slip.amount) === order.totalAmount : undefined,
      hasSlip: Boolean(slip),
      latestSlipId: slip?.id,
      slipUrl: slip ? `/api/slips/${slip.id}` : undefined,
      slipMimeType: slip?.mimeType,
      status: order.status,
      statusLabel: th.Status[order.status],
      rejectionReason: order.rejectionReason,
      history,
      updatedAtText: thaiDateTime.format(order.updatedAt),
      pickedUpAtIso: order.pickedUpAt ? order.pickedUpAt.toISOString() : null,
      pickedUpTimeText: order.pickedUpAt ? `${thaiTimeOnly.format(order.pickedUpAt)} น.` : undefined,
      pickedUpDateTimeText: order.pickedUpAt ? thaiDateTime.format(order.pickedUpAt) : undefined,
      shippedAtIso: order.shippedAt ? order.shippedAt.toISOString() : null,
      shippedTimeText: order.shippedAt ? `${thaiTimeOnly.format(order.shippedAt)} น.` : undefined,
      shippedDateTimeText: order.shippedAt ? thaiDateTime.format(order.shippedAt) : undefined,
      duplicateSlipOrderNumbers: duplicates.get(order.orderNumber),
    };
  });
}
