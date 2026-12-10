// ดึงคำสั่งซื้อทั้งหมด + ข้อมูลนักศึกษา + สลิปล่าสุด สำหรับส่งออก Excel
// (ไม่ดึงตัวไฟล์สลิป slips.file_data เพราะใหญ่และไม่ได้ใช้)
import "server-only";
import { desc, eq, inArray } from "drizzle-orm";
import type { Database } from "@/server/db";
import { orders, slips, users, type Order } from "@/server/db/schema";
import type { OrderExportRow } from "@/server/services/excel";

/** ดึงคำสั่งซื้อเรียงตามเลขคำสั่งซื้อ (ไม่ใส่ status = เอาทุกสถานะ) */
export async function fetchOrdersForExport(
  db: Database,
  status?: Order["status"]
): Promise<OrderExportRow[]> {
  const orderRows = await db
    .select({
      orderId: orders.id,
      orderNumber: orders.orderNumber,
      createdAt: orders.createdAt,
      studentId: users.studentId,
      fullName: users.fullName,
      email: users.email,
      phone: users.phone,
      size: orders.size,
      quantity: orders.quantity,
      unitPrice: orders.unitPrice,
      deliveryMethod: orders.deliveryMethod,
      shippingFee: orders.shippingFee,
      totalAmount: orders.totalAmount,
      status: orders.status,
      pickedUpAt: orders.pickedUpAt,
      shippedAt: orders.shippedAt,
      recipientName: orders.recipientName,
      recipientPhone: orders.recipientPhone,
      shippingAddress: orders.shippingAddress,
      shippingPostalCode: orders.shippingPostalCode,
      trackingNumber: orders.trackingNumber,
    })
    .from(orders)
    .innerJoin(users, eq(orders.userId, users.id))
    .where(status ? eq(orders.status, status) : undefined)
    // เลขคำสั่งซื้อเติม 0 ข้างหน้าครบ 6 หลัก (ENG-000001) เรียงแบบข้อความได้ถูกต้อง
    .orderBy(orders.orderNumber);

  if (orderRows.length === 0) return [];

  // สลิปของคำสั่งซื้อเหล่านี้ เรียงใหม่ → เก่า แล้วเก็บแค่อันแรก (ล่าสุด) ของแต่ละคำสั่งซื้อ
  const slipRows = await db
    .select({
      orderId: slips.orderId,
      transferredAt: slips.transferredAt,
      amount: slips.amount,
      bankCode: slips.bankCode,
    })
    .from(slips)
    .where(inArray(slips.orderId, orderRows.map((row) => row.orderId)))
    .orderBy(desc(slips.createdAt));

  const latestSlip = new Map<string, (typeof slipRows)[number]>();
  for (const slip of slipRows) {
    if (!latestSlip.has(slip.orderId)) latestSlip.set(slip.orderId, slip);
  }

  return orderRows.map(({ orderId, ...row }) => {
    const slip = latestSlip.get(orderId);
    return {
      ...row,
      slip: slip
        ? {
            transferredAt: slip.transferredAt,
            // คอลัมน์ numeric ได้ค่ากลับมาเป็นข้อความ เช่น "350.00"
            amount: Number(slip.amount),
            bankCode: slip.bankCode,
          }
        : null,
    };
  });
}
