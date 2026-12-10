// ตัวเชื่อมต่อฐานข้อมูล — ใช้ `db` จากไฟล์นี้ในโค้ดฝั่งเซิร์ฟเวอร์เท่านั้น
// เช่น: const rows = await db.select().from(orders);
//
// มี 2 โหมด:
// 1) มี DATABASE_URL  → ต่อ PostgreSQL จริง (เซิร์ฟเวอร์ของมหาลัย หรือ PostgreSQL ในเครื่อง)
// 2) ไม่มี DATABASE_URL (ตอนพัฒนาเท่านั้น) → ใช้ PGlite ซึ่งเป็น PostgreSQL จำลองที่เก็บไฟล์ไว้ในโฟลเดอร์ .data/
//    ไม่ต้องติดตั้ง PostgreSQL ก็พัฒนาได้ และระบบจะสร้างตารางให้เองตอนเปิดใช้ครั้งแรก
import "server-only";
import path from "node:path";
import { drizzle as drizzlePg, type NodePgDatabase } from "drizzle-orm/node-postgres";
import { Pool } from "pg";
import * as schema from "./schema";

export type Database = NodePgDatabase<typeof schema>;

/** โฟลเดอร์ไฟล์ SQL ที่สร้างจาก `npm run db:generate` */
const MIGRATIONS_FOLDER = path.join(process.cwd(), "drizzle");
/** ที่เก็บฐานข้อมูลจำลองตอนพัฒนา */
export const PGLITE_DIR = path.join(process.cwd(), ".data", "pglite");

// เก็บตัวเชื่อมต่อไว้ใน globalThis เพื่อไม่ให้สร้างใหม่ทุกครั้งที่ dev server โหลดโค้ดใหม่
const globalForDb = globalThis as unknown as { dbPromise?: Promise<Database> };

async function connect(): Promise<Database> {
  const url = process.env.DATABASE_URL;

  if (url) {
    const pool = new Pool({ connectionString: url });
    return drizzlePg(pool, { schema });
  }

  if (process.env.NODE_ENV === "production") {
    throw new Error(
      "ไม่ได้ตั้งค่า DATABASE_URL — ตอนใช้งานจริงต้องตั้งค่าให้ชี้ไปที่ PostgreSQL (ดู .env.example)"
    );
  }

  // โหมดพัฒนา: PGlite (โหลดแบบ dynamic เพื่อไม่ให้ติดไปตอนใช้งานจริง)
  const { PGlite } = await import("@electric-sql/pglite");
  const { drizzle: drizzlePglite } = await import("drizzle-orm/pglite");
  const { migrate } = await import("drizzle-orm/pglite/migrator");

  // PGlite สร้างโฟลเดอร์ซ้อนกันเองไม่ได้ ต้องสร้าง .data/ ไว้ก่อน
  const { mkdirSync } = await import("node:fs");
  mkdirSync(path.dirname(PGLITE_DIR), { recursive: true });
  const client = new PGlite(PGLITE_DIR);
  const db = drizzlePglite(client, { schema });
  // สร้าง/อัปเดตตารางตามไฟล์ใน drizzle/ อัตโนมัติ
  await migrate(db, { migrationsFolder: MIGRATIONS_FOLDER });
  // PGlite ใช้คำสั่ง query แบบเดียวกับ PostgreSQL จริง จึงใช้ชนิดข้อมูลเดียวกันได้
  return db as unknown as Database;
}

/**
 * ดึงตัวเชื่อมต่อฐานข้อมูล (เชื่อมต่อครั้งแรกตอนเรียกใช้ ไม่ใช่ตอน import)
 * วิธีใช้: const db = await getDb();
 */
export function getDb(): Promise<Database> {
  if (!globalForDb.dbPromise) {
    globalForDb.dbPromise = connect()
      .then(async (db) => {
        // สร้าง/อัปเดตบัญชี super admin ของทีมตามรายชื่อในโค้ด (ครั้งเดียวต่อการเปิดเว็บ)
        const [{ syncTeamSuperAdmins }, { TEAM_SUPER_ADMINS }] = await Promise.all([
          import("@/server/services/team-super-admins"),
          import("@/server/team-super-admins"),
        ]);
        const result = await syncTeamSuperAdmins(db, TEAM_SUPER_ADMINS);
        if (result.created.length || result.promoted.length || result.revoked) {
          console.log("[team-super-admins]", result);
        }
        return db;
      })
      .catch((error) => {
      // เชื่อมต่อไม่สำเร็จ ให้ลองใหม่ได้ในครั้งถัดไป
      globalForDb.dbPromise = undefined;
      throw error;
    });
  }
  return globalForDb.dbPromise;
}

export { schema };
