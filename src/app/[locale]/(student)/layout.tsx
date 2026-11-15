// ทุกหน้าในกลุ่ม (student) — สั่งจอง, ชำระเงิน, อัปโหลดสลิป, คำสั่งซื้อของฉัน — ต้องล็อกอินก่อน
import { requireUser } from "@/server/auth/session";

export default async function StudentLayout({ children }: { children: React.ReactNode }) {
  await requireUser(); // ยังไม่ล็อกอิน → พาไปหน้า Login
  return children;
}
