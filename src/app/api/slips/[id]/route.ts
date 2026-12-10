// เปิดดูไฟล์สลิป: GET /api/slips/<รหัสสลิป>
// ดูได้เฉพาะแอดมิน หรือเจ้าของคำสั่งซื้อนั้นเท่านั้น
import { eq } from "drizzle-orm";
import { getDb, schema } from "@/server/db";
import { getCurrentUser } from "@/server/auth/session";
import { canViewAnyOrderSlip } from "@/lib/permissions";

export async function GET(_request: Request, { params }: RouteContext<"/api/slips/[id]">) {
  const user = await getCurrentUser();
  if (!user) return new Response("Unauthorized", { status: 401 });

  const { id } = await params;
  // รหัสสลิปเป็น UUID — ถ้ารูปแบบไม่ถูก ไม่ต้องถามฐานข้อมูล
  if (!/^[0-9a-f-]{36}$/i.test(id)) return new Response("Not found", { status: 404 });

  const db = await getDb();
  const [slip] = await db
    .select({
      fileData: schema.slips.fileData,
      mimeType: schema.slips.mimeType,
      fileName: schema.slips.fileName,
      ownerId: schema.orders.userId,
    })
    .from(schema.slips)
    .innerJoin(schema.orders, eq(schema.orders.id, schema.slips.orderId))
    .where(eq(schema.slips.id, id))
    .limit(1);

  const isAllowedAdmin = canViewAnyOrderSlip(user) && !user.mustChangePassword;
  if (!slip || (!isAllowedAdmin && slip.ownerId !== user.id)) {
    return new Response("Not found", { status: 404 });
  }

  return new Response(new Uint8Array(slip.fileData), {
    headers: {
      "Content-Type": slip.mimeType,
      // inline = เปิดดูในเบราว์เซอร์ (ไม่ดาวน์โหลด)
      "Content-Disposition": `inline; filename*=UTF-8''${encodeURIComponent(slip.fileName)}`,
      // ข้อมูลส่วนตัว ห้ามเก็บไว้ใน cache ที่ใช้ร่วมกัน
      "Cache-Control": "private, no-store",
      "X-Content-Type-Options": "nosniff",
    },
  });
}
