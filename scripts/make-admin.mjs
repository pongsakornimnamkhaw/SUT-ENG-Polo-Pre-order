// ตั้งบัญชีให้เป็นเจ้าหน้าที่ (แอดมิน) หรือ super admin
// วิธีใช้: สมัครสมาชิกผ่านหน้าเว็บก่อน แล้วรัน
//   npm run admin:make -- อีเมลของบัญชีนั้น            → แอดมิน
//   (super admin ไม่ต้องใช้สคริปต์นี้แล้ว — กำหนดในรายชื่อทีม src/server/team-super-admins.ts
//    ใช้ --super ได้ชั่วคราว แต่เว็บจะถอนสิทธิ์คืนตอนเริ่มทำงานครั้งถัดไป ถ้าอีเมลไม่อยู่ในรายชื่อทีม)
// ถอนสิทธิ์ (กลับเป็นนักศึกษา):
//   npm run admin:make -- อีเมลของบัญชีนั้น --remove
//
// การสร้าง/ถอนสิทธิ์แอดมินทั่วไปทำผ่านหน้าเว็บ /admin/super ได้เลย
// ใช้ DATABASE_URL จาก .env.local หรือตัวแปรของระบบ ถ้าไม่มี จะใช้ฐานข้อมูลจำลองใน .data/pglite
// (ถ้าใช้ฐานข้อมูลจำลอง ต้องปิด npm run dev ก่อน เพราะเปิดพร้อมกัน 2 โปรแกรมไม่ได้)
import { existsSync } from "node:fs";
import { loadEnvFile } from "node:process";

if (existsSync(".env.local")) loadEnvFile(".env.local");

const email = process.argv[2]?.trim().toLowerCase();
const remove = process.argv.includes("--remove");
const superAdmin = process.argv.includes("--super");
if (!email || email.startsWith("--")) {
  console.error("กรุณาระบุอีเมล เช่น: npm run admin:make -- staff@sut.ac.th [--super | --remove]");
  process.exit(1);
}

// --remove = นักศึกษา, --super = แอดมิน + super, ไม่ใส่อะไร = แอดมินทั่วไป
const role = remove ? "student" : "admin";
const isSuper = !remove && superAdmin;

const sql =
  "UPDATE users SET role = $1, is_super_admin = $2 WHERE email = $3 RETURNING full_name, email, role, is_super_admin";
let rows;

if (process.env.DATABASE_URL) {
  const { default: pg } = await import("pg");
  const client = new pg.Client({ connectionString: process.env.DATABASE_URL });
  await client.connect();
  rows = (await client.query(sql, [role, isSuper, email])).rows;
  await client.end();
} else {
  const { PGlite } = await import("@electric-sql/pglite");
  const db = new PGlite("./.data/pglite");
  rows = (await db.query(sql, [role, isSuper, email])).rows;
  await db.close();
}

if (rows.length === 0) {
  console.error(`ไม่พบบัญชีอีเมล ${email} — ต้องสมัครสมาชิกผ่านหน้าเว็บก่อน`);
  process.exit(1);
}
const { full_name, role: newRole, is_super_admin } = rows[0];
console.log(`เรียบร้อย: ${full_name} (${rows[0].email}) → ${is_super_admin ? "super admin" : newRole}`);
