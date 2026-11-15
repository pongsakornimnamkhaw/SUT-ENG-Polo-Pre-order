// ส่งออกคำสั่งซื้อเป็นไฟล์ Excel
// GET /api/admin/orders/export                  → ทุกสถานะ
// GET /api/admin/orders/export?status=verified  → เฉพาะสถานะนั้น (pending / verified / rejected)
import { getDb } from "@/server/db";
import { orderStatus, type Order } from "@/server/db/schema";
import { buildOrdersWorkbook, exportFileName, XLSX_CONTENT_TYPE } from "@/server/services/excel";
import { fetchOrdersForExport } from "@/server/services/order-export";

// ข้อมูลเปลี่ยนตลอด ห้าม cache
export const dynamic = "force-dynamic";

/**
 * ใครดาวน์โหลดได้บ้าง
 * ตอนนี้ยังไม่มีระบบ Login จึงเปิดให้เฉพาะตอนพัฒนาในเครื่อง (ไฟล์มีอีเมลและเบอร์โทรนักศึกษา)
 * เมื่อทำระบบ Login แล้ว ให้เปลี่ยนเป็นเช็คว่าผู้ใช้ที่ล็อกอินอยู่มี role = "admin"
 */
function canExport(): boolean {
  return process.env.NODE_ENV !== "production";
}

function isOrderStatus(value: string): value is Order["status"] {
  return (orderStatus.enumValues as readonly string[]).includes(value);
}

export async function GET(request: Request): Promise<Response> {
  if (!canExport()) {
    return new Response("Forbidden", { status: 403 });
  }

  const statusParam = new URL(request.url).searchParams.get("status");
  if (statusParam !== null && !isOrderStatus(statusParam)) {
    return new Response("Invalid status", { status: 400 });
  }

  const db = await getDb();
  const rows = await fetchOrdersForExport(db, statusParam ?? undefined);
  const file = await buildOrdersWorkbook(rows);

  return new Response(file, {
    headers: {
      "Content-Type": XLSX_CONTENT_TYPE,
      "Content-Disposition": `attachment; filename="${exportFileName(new Date())}"`,
      "Cache-Control": "no-store",
    },
  });
}
