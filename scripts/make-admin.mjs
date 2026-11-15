// ตั้งบัญชีให้เป็นเจ้าหน้าที่ (แอดมิน)
// วิธีใช้: สมัครสมาชิกผ่านหน้าเว็บก่อน แล้วรัน
//   npm run admin:make -- อีเมลของบัญชีนั้น
// ถอนสิทธิ์แอดมิน:
//   npm run admin:make -- อีเมลของบัญชีนั้น --remove
//
// ใช้ DATABASE_URL จาก .env.local หรือตัวแปรของระบบ ถ้าไม่มี จะใช้ฐานข้อมูลจำลองใน .data/pglite
// (ถ้าใช้ฐานข้อมูลจำลอง ต้องปิด npm run dev ก่อน เพราะเปิดพร้อมกัน 2 โปรแกรมไม่ได้)
import { existsSync } from "node:fs";
import { loadEnvFile } from "node:process";

if (existsSync(".env.local")) loadEnvFile(".env.local");

const email = process.argv[2]?.trim().toLowerCase();
const role = process.argv.includes("--remove") ? "student" : "admin";
if (!email || email.startsWith("--")) {
  console.error("กรุณาระบุอีเมล เช่น: npm run admin:make -- staff@sut.ac.th");
  process.exit(1);
}

const sql = "UPDATE users SET role = $1 WHERE email = $2 RETURNING full_name, email, role";
let rows;

if (process.env.DATABASE_URL) {
  const { default: pg } = await import("pg");
  const client = new pg.Client({ connectionString: process.env.DATABASE_URL });
  await client.connect();
  rows = (await client.query(sql, [role, email])).rows;
  await client.end();
} else {
  const { PGlite } = await import("@electric-sql/pglite");
  const db = new PGlite("./.data/pglite");
  rows = (await db.query(sql, [role, email])).rows;
  await db.close();
}

if (rows.length === 0) {
  console.error(`ไม่พบบัญชีอีเมล ${email} — ต้องสมัครสมาชิกผ่านหน้าเว็บก่อน`);
  process.exit(1);
}
console.log(`เรียบร้อย: ${rows[0].full_name} (${rows[0].email}) → ${rows[0].role}`);
