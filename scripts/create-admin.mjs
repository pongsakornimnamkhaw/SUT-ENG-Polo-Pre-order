// สร้างบัญชีผู้ดูแลระบบ (Admin) ใหม่ หรืออัปเดตสิทธิ์และรหัสผ่านของผู้ใช้ที่มีอยู่แล้ว
// วิธีใช้:
//   npm run admin:create -- <email> <password> [fullName]
// ตัวอย่าง:
//   npm run admin:create -- admin@sut.ac.th Admin1234! "Admin Staff"
import { existsSync } from "node:fs";
import { loadEnvFile } from "node:process";
import { randomBytes, scrypt } from "node:crypto";
import { promisify } from "node:util";

if (existsSync(".env.local")) loadEnvFile(".env.local");

const scryptAsync = promisify(scrypt);
const KEY_LENGTH = 64;

async function hashPassword(password) {
  const salt = randomBytes(16);
  const hash = await scryptAsync(password, salt, KEY_LENGTH);
  return `scrypt$${salt.toString("base64")}$${hash.toString("base64")}`;
}

const args = process.argv.slice(2).filter((arg) => !arg.startsWith("--"));
const email = args[0]?.trim().toLowerCase();
const password = args[1]?.trim();
const fullName = args[2]?.trim() || "Administrator";

if (!email || !password) {
  console.error("กรุณาระบุอีเมลและรหัสผ่าน เช่น: npm run admin:create -- admin@sut.ac.th Admin1234! \"Admin Staff\"");
  process.exit(1);
}

if (password.length < 8) {
  console.error("รหัสผ่านต้องมีความยาวอย่างน้อย 8 ตัวอักษร");
  process.exit(1);
}

const passwordHash = await hashPassword(password);

let runQuery;
let closeConnection;

if (process.env.DATABASE_URL) {
  const { default: pg } = await import("pg");
  const client = new pg.Client({ connectionString: process.env.DATABASE_URL });
  await client.connect();
  runQuery = (sql, params) => client.query(sql, params);
  closeConnection = () => client.end();
} else {
  const { PGlite } = await import("@electric-sql/pglite");
  const db = new PGlite("./.data/pglite");
  runQuery = (sql, params) => db.query(sql, params);
  closeConnection = () => db.close();
}

try {
  // ตรวจสอบว่ามีผู้ใช้นี้อยู่แล้วหรือไม่
  const checkRes = await runQuery("SELECT id, email, role, full_name FROM users WHERE email = $1", [email]);

  let result;
  if (checkRes.rows.length > 0) {
    // อัปเดตรหัสผ่านและ role เป็น admin
    const updateRes = await runQuery(
      "UPDATE users SET role = 'admin', password_hash = $1, full_name = COALESCE(NULLIF($2, 'Administrator'), full_name) WHERE email = $3 RETURNING id, full_name, email, role",
      [passwordHash, fullName, email]
    );
    result = updateRes.rows[0];
    console.log(`[อัปเดตสำเร็จ] บัญชี ${result.full_name} (${result.email}) ถูกตั้งค่าเป็น admin และอัปเดตรหัสผ่านแล้ว`);
  } else {
    // สร้างผู้ใช้ใหม่
    const insertRes = await runQuery(
      "INSERT INTO users (email, password_hash, full_name, role) VALUES ($1, $2, $3, 'admin') RETURNING id, full_name, email, role",
      [email, passwordHash, fullName]
    );
    result = insertRes.rows[0];
    console.log(`[สร้างสำเร็จ] สร้างบัญชีแอดมินใหม่เรียบร้อย: ${result.full_name} (${result.email})`);
  }
} catch (error) {
  console.error("เกิดข้อผิดพลาดในการสร้างบัญชี:", error);
  process.exit(1);
} finally {
  await closeConnection();
}

