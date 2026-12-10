// ตั้งบัญชีให้เป็นเจ้าหน้าที่ (Finance Admin / Pickup Admin) หรือ super admin
// วิธีใช้: สมัครสมาชิกผ่านหน้าเว็บก่อน แล้วรัน
//   npm run admin:make -- อีเมลของบัญชีนั้น              → Finance Admin (ค่าเริ่มต้น — หน้าภาพรวม + Excel)
//   npm run admin:make -- อีเมลของบัญชีนั้น --finance    → Finance Admin
//   npm run admin:make -- อีเมลของบัญชีนั้น --pickup     → Pickup Admin (หน้ารับเสื้อ / จัดส่ง)
//   npm run admin:make -- อีเมลของบัญชีนั้น --super      → Super Admin (เข้าถึงทั้ง 3 หน้า)
//   (หมายเหตุ: super admin ถาวรกำหนดใน src/server/team-super-admins.ts — ถ้าอีเมลไม่อยู่ในรายชื่อ เว็บจะลดสิทธิ์คืนตอนรีสตาร์ต)
// ถอนสิทธิ์ (กลับเป็นนักศึกษา):
//   npm run admin:make -- อีเมลของบัญชีนั้น --remove
//
// การสร้าง/เปลี่ยนประเภท/ถอนสิทธิ์แอดมินทั่วไปทำผ่านหน้าเว็บ /admin/super ได้เลย
// ใช้ DATABASE_URL จาก .env.local หรือตัวแปรของระบบ ถ้าไม่มี จะใช้ฐานข้อมูลจำลองใน .data/pglite
// (ถ้าใช้ฐานข้อมูลจำลอง ต้องปิด npm run dev ก่อน เพราะเปิดพร้อมกัน 2 โปรแกรมไม่ได้)
import { existsSync } from "node:fs";
import { loadEnvFile } from "node:process";

if (existsSync(".env.local")) loadEnvFile(".env.local");

const email = process.argv[2]?.trim().toLowerCase();
const remove = process.argv.includes("--remove");
const superAdmin = process.argv.includes("--super");
const finance = process.argv.includes("--finance");
const pickup = process.argv.includes("--pickup");

if (!email || email.startsWith("--")) {
  console.error(
    "กรุณาระบุอีเมล เช่น: npm run admin:make -- staff@sut.ac.th [--finance | --pickup | --super | --remove]",
  );
  process.exit(1);
}
if (finance && pickup) {
  console.error("ไม่สามารถระบุ --finance และ --pickup พร้อมกันได้");
  process.exit(1);
}

// --remove = student, --super = super_admin, --pickup = pickup_admin, อื่น ๆ (--finance หรือไม่ใส่) = finance_admin
const role = remove ? "student" : "admin";
const isSuper = !remove && superAdmin;
const adminScope = remove || isSuper ? null : pickup ? "pickup" : "finance";

const sql =
  "UPDATE users SET role = $1, admin_scope = $2, is_super_admin = $3 WHERE email = $4 RETURNING full_name, email, role, admin_scope, is_super_admin";
let rows;

if (process.env.DATABASE_URL) {
  const { default: pg } = await import("pg");
  const client = new pg.Client({ connectionString: process.env.DATABASE_URL });
  await client.connect();
  rows = (await client.query(sql, [role, adminScope, isSuper, email])).rows;
  await client.end();
} else {
  const { PGlite } = await import("@electric-sql/pglite");
  const db = new PGlite("./.data/pglite");
  rows = (await db.query(sql, [role, adminScope, isSuper, email])).rows;
  await db.close();
}

if (rows.length === 0) {
  console.error(`ไม่พบบัญชีอีเมล ${email} — ต้องสมัครสมาชิกผ่านหน้าเว็บก่อน`);
  process.exit(1);
}
const { full_name, role: newRole, admin_scope: newScope, is_super_admin } = rows[0];
const label =
  newRole !== "admin"
    ? "student"
    : is_super_admin
      ? "super_admin"
      : newScope === "pickup"
        ? "pickup_admin"
        : "finance_admin";
console.log(`เรียบร้อย: ${full_name} (${rows[0].email}) → ${label}`);
