// ตั้งค่า drizzle-kit (เครื่องมือสร้างไฟล์ SQL และอัปเดตตารางในฐานข้อมูล)
// คำสั่งที่ใช้: npm run db:generate / db:migrate / db:studio
import { existsSync, mkdirSync } from "node:fs";
import { loadEnvFile } from "node:process";
import { defineConfig } from "drizzle-kit";

// อ่านค่า DATABASE_URL จาก .env.local แบบเดียวกับที่ Next.js อ่าน
if (existsSync(".env.local")) loadEnvFile(".env.local");

const url = process.env.DATABASE_URL;

// PGlite สร้างโฟลเดอร์ซ้อนกันเองไม่ได้ ต้องสร้าง .data/ ไว้ก่อน
if (!url) mkdirSync("./.data", { recursive: true });

export default url
  ? defineConfig({
      dialect: "postgresql",
      schema: "./src/server/db/schema.ts",
      out: "./drizzle",
      dbCredentials: { url },
    })
  : // ไม่มี DATABASE_URL = โหมดพัฒนา ใช้ฐานข้อมูลจำลอง PGlite ในโฟลเดอร์ .data/pglite
    // (ปิด dev server ก่อนรัน db:studio เพราะ PGlite เปิดพร้อมกัน 2 โปรแกรมไม่ได้)
    defineConfig({
      dialect: "postgresql",
      driver: "pglite",
      schema: "./src/server/db/schema.ts",
      out: "./drizzle",
      dbCredentials: { url: "./.data/pglite" },
    });
