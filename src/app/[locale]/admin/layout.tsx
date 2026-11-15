// หน้าของเจ้าหน้าที่ — ต้องล็อกอินด้วยบัญชีที่มีบทบาท admin เท่านั้น
import { requireAdmin } from "@/server/auth/session";

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  await requireAdmin(); // ไม่ใช่แอดมิน → พากลับหน้าแรก
  return children;
}
