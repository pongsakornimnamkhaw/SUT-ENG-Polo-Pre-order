// ศูนย์กลางกติกาสิทธิ์ผู้ใช้ 4 ระดับ (Single Source of Truth ใช้ร่วมกันทั้ง Server และ Client)
// 1. student       — นักศึกษา (ค่าเริ่มต้น)
// 2. finance_admin — เจ้าหน้าที่การเงิน (เข้าถึงเฉพาะหน้าภาพรวม /admin, ส่งออก Excel และสิทธิ์นักศึกษา)
// 3. pickup_admin  — เจ้าหน้าที่รับเสื้อ/จัดส่ง (เข้าถึงเฉพาะหน้า /admin/pickup และสิทธิ์นักศึกษา, ดูสลิปได้แต่ส่งออก Excel ไม่ได้)
// 4. super_admin   — ผู้ดูแลสูงสุด (เข้าถึงครบทุกหน้าหลังบ้านและฝั่งนักศึกษา)

export const ADMIN_SCOPES = ["finance", "pickup"] as const;
export type AdminScope = (typeof ADMIN_SCOPES)[number];

export type UserPermissionRole =
  | "student"
  | "finance_admin"
  | "pickup_admin"
  | "super_admin";

export type PermissionSubject = {
  role: "student" | "admin";
  adminScope?: AdminScope | null;
  isSuperAdmin?: boolean;
};

export function isValidAdminScope(value: string): value is AdminScope {
  return (ADMIN_SCOPES as readonly string[]).includes(value);
}

/**
 * แปลงข้อมูลผู้ใช้จากฐานข้อมูลเป็น 1 ใน 4 ระดับสิทธิ์มาตรฐาน
 * - role !== "admin" → "student"
 * - isSuperAdmin === true → "super_admin"
 * - adminScope === "pickup" → "pickup_admin"
 * - อื่น ๆ (รวมแอดมินเดิมที่ adminScope เป็น null) → "finance_admin"
 */
export function getUserPermissionRole(
  user: PermissionSubject | null | undefined,
): UserPermissionRole {
  if (!user || user.role !== "admin") return "student";
  if (user.isSuperAdmin) return "super_admin";
  return user.adminScope === "pickup" ? "pickup_admin" : "finance_admin";
}

export function isAdminUser(user: PermissionSubject | null | undefined): boolean {
  return getUserPermissionRole(user) !== "student";
}

/** เข้าหน้าภาพรวม /admin และอนุมัติ/ปฏิเสธสลิปได้ */
export function canAccessAdminOverview(user: PermissionSubject | null | undefined): boolean {
  const role = getUserPermissionRole(user);
  return role === "finance_admin" || role === "super_admin";
}

/** เข้าหน้ารับเสื้อ / จัดส่ง (/admin/pickup) และบันทึกรับเสื้อ/จัดส่งพัสดุได้ */
export function canAccessAdminPickup(user: PermissionSubject | null | undefined): boolean {
  const role = getUserPermissionRole(user);
  return role === "pickup_admin" || role === "super_admin";
}

/** เข้าหน้า Super Admin (/admin/super) และจัดการบัญชีแอดมิน/รอบการจอง/แก้ไขคำสั่งซื้อได้ */
export function canAccessSuperAdmin(user: PermissionSubject | null | undefined): boolean {
  return getUserPermissionRole(user) === "super_admin";
}

/** เฉพาะ Finance Admin และ Super Admin เท่านั้นที่ดาวน์โหลด Excel ได้ */
export function canExportOrdersExcel(user: PermissionSubject | null | undefined): boolean {
  return canAccessAdminOverview(user);
}

/** แอดมินทุกประเภท (Finance, Pickup, Super Admin) ดูรูปสลิปของคำสั่งซื้อได้ */
export function canViewAnyOrderSlip(user: PermissionSubject | null | undefined): boolean {
  return isAdminUser(user);
}

/** หน้าหลักหลังเข้าสู่ระบบหรือเปลี่ยนรหัสผ่านเริ่มต้นตามสิทธิ์ */
export function getDefaultAdminHome(
  user: PermissionSubject | null | undefined,
): "/admin" | "/admin/pickup" | "/" {
  const role = getUserPermissionRole(user);
  if (role === "super_admin" || role === "finance_admin") return "/admin";
  if (role === "pickup_admin") return "/admin/pickup";
  return "/";
}
