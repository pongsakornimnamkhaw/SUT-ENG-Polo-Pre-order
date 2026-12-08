// ส่งออกคำสั่งซื้อเป็นไฟล์ Excel
// GET /api/admin/orders/export                  → ทุกสถานะ
// GET /api/admin/orders/export?status=verified  → เฉพาะสถานะนั้น (pending / verified / rejected)
import { getDb } from "@/server/db";
import { getCurrentUser } from "@/server/auth/session";
import { canExportOrdersExcel } from "@/lib/permissions";
import { orderStatus, type Order } from "@/server/db/schema";
import { buildOrdersWorkbook, exportFileName, XLSX_CONTENT_TYPE } from "@/server/services/excel";
import { fetchOrdersForExport } from "@/server/services/order-export";

// ข้อมูลเปลี่ยนตลอด ห้าม cache
export const dynamic = "force-dynamic";

/**
 * ใครดาวน์โหลดได้บ้าง: เฉพาะ Finance Admin และ Super Admin ที่ล็อกอินอยู่ (ไฟล์มีอีเมลและเบอร์โทรนักศึกษา)
 * แอดมินใหม่ที่ยังไม่ได้เปลี่ยนรหัสเริ่มต้น ต้องเปลี่ยนก่อนเหมือนหน้าแอดมินอื่น ๆ
 */
async function canExport(): Promise<boolean> {
  const user = await getCurrentUser();
  return Boolean(user && canExportOrdersExcel(user) && !user.mustChangePassword);
}

function isOrderStatus(value: string): value is Order["status"] {
  return (orderStatus.enumValues as readonly string[]).includes(value);
}

export async function GET(request: Request): Promise<Response> {
  if (!(await canExport())) {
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
