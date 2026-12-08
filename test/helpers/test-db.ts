// ฐานข้อมูล PGlite ในหน่วยความจำสำหรับเทสต์ (ไม่แตะ .data/ และหายไปเมื่อเทสต์จบ)
import path from "node:path";
import { eq } from "drizzle-orm";
import { PGlite } from "@electric-sql/pglite";
import { drizzle } from "drizzle-orm/pglite";
import { migrate } from "drizzle-orm/pglite/migrator";
import type { Database } from "@/server/db";
import * as schema from "@/server/db/schema";

export async function createTestDb(): Promise<Database> {
  const db = drizzle(new PGlite(), { schema });
  await migrate(db, { migrationsFolder: path.join(process.cwd(), "drizzle") });
  return db as unknown as Database;
}

/**
 * ข้อมูลตัวอย่าง:
 * - ENG-000001 สมชาย M×1 verified มี 2 สลิป (ใช้อันใหม่: 350 บาท kbank)
 * - ENG-000002 กมลชนก S×2 pending สลิป 650 บาท bbl (ยอดไม่ตรง)
 * - ENG-000003 สมชาย XL×1 rejected ไม่มีสลิป
 */
export async function seedSampleOrders(db: Database): Promise<void> {
  const [somchai, kamon] = await db
    .insert(schema.users)
    .values([
      {
        studentId: "B6512345",
        email: "somchai@example.com",
        fullName: "สมชาย ใจดี",
        phone: "0812345678",
      },
      { studentId: "B6609871", email: "kamon@example.com", fullName: "กมลชนก แสงทอง" },
    ])
    .returning({ id: schema.users.id });

  // ใส่ ENG-000002 ก่อน เพื่อเช็คว่าผลลัพธ์เรียงตามเลขคำสั่งซื้อ ไม่ใช่ตามลำดับที่ใส่
  const [order2, order1] = await db
    .insert(schema.orders)
    .values([
      {
        orderNumber: "ENG-000002",
        userId: kamon.id,
        size: "S",
        quantity: 2,
        unitPrice: 350,
        totalAmount: 700,
        status: "pending",
        createdAt: new Date("2026-11-06T14:00:00Z"),
      },
      {
        orderNumber: "ENG-000001",
        userId: somchai.id,
        size: "M",
        quantity: 1,
        unitPrice: 350,
        totalAmount: 350,
        status: "verified",
        createdAt: new Date("2026-11-06T13:00:00Z"),
      },
      {
        orderNumber: "ENG-000003",
        userId: somchai.id,
        size: "XL",
        quantity: 1,
        unitPrice: 350,
        totalAmount: 350,
        status: "rejected",
        createdAt: new Date("2026-11-06T15:00:00Z"),
      },
    ])
    .returning({ id: schema.orders.id });

  const file = { fileName: "slip.png", mimeType: "image/png", fileSize: 3, fileData: Buffer.from([1, 2, 3]) };
  await db.insert(schema.slips).values([
    {
      ...file,
      orderId: order1.id,
      transferredAt: new Date("2026-11-07T06:00:00Z"),
      amount: "300.00",
      bankCode: "scb",
      createdAt: new Date("2026-11-07T06:05:00Z"),
    },
    {
      ...file,
      orderId: order1.id,
      transferredAt: new Date("2026-11-07T07:32:00Z"),
      amount: "350.00",
      bankCode: "kbank",
      createdAt: new Date("2026-11-07T07:35:00Z"),
    },
    {
      ...file,
      orderId: order2.id,
      transferredAt: new Date("2026-11-07T08:00:00Z"),
      amount: "650.00",
      bankCode: "bbl",
      createdAt: new Date("2026-11-07T08:01:00Z"),
    },
  ]);
}

/** แอดมินตัวอย่าง (เจ้าหน้าที่ไม่มีรหัสนักศึกษา) — คืนค่า id ของแอดมิน */
export async function seedAdmin(db: Database): Promise<string> {
  const [admin] = await db
    .insert(schema.users)
    .values({ email: "staff@example.com", fullName: "เจ้าหน้าที่ทดสอบ", role: "admin" })
    .returning({ id: schema.users.id });
  return admin.id;
}

/** หาคำสั่งซื้อจากเลข เช่น "ENG-000002" (ใช้ในเทสต์) */
export async function findOrder(
  db: Database,
  orderNumber: string
): Promise<{ id: string; status: schema.Order["status"] }> {
  const [order] = await db
    .select({ id: schema.orders.id, status: schema.orders.status })
    .from(schema.orders)
    .where(eq(schema.orders.orderNumber, orderNumber))
    .limit(1);
  if (!order) throw new Error(`ไม่พบคำสั่งซื้อ ${orderNumber} ในข้อมูลตัวอย่าง`);
  return order;
}

/** เพิ่มคำสั่งซื้อแบบจัดส่งพัสดุ 1 รายการ (อิงผู้ใช้คนแรกในตาราง users) — คืนค่า orderId */
export async function seedShippingOrder(
  db: Database,
  overrides: Partial<typeof schema.orders.$inferInsert> = {}
): Promise<string> {
  const [user] = await db.select({ id: schema.users.id }).from(schema.users).limit(1);
  if (!user) throw new Error("ต้องมีผู้ใช้อย่างน้อย 1 คนก่อนเรียก seedShippingOrder");

  const unitPrice = overrides.unitPrice ?? 250;
  const quantity = overrides.quantity ?? 2;
  const shippingFee = overrides.shippingFee ?? 50;
  const totalAmount = overrides.totalAmount ?? unitPrice * quantity + shippingFee;

  const [inserted] = await db
    .insert(schema.orders)
    .values({
      orderNumber: "ENG-000099",
      userId: user.id,
      size: "L",
      quantity,
      unitPrice,
      deliveryMethod: "shipping",
      shippingFee,
      totalAmount,
      status: "verified",
      recipientName: "สมชาย ใจดี",
      recipientPhone: "0812345678",
      shippingAddress: "111 ถ.มหาวิทยาลัย ต.สุรนารี อ.เมือง จ.นครราชสีมา",
      shippingPostalCode: "30000",
      createdAt: new Date("2026-11-06T16:00:00Z"),
      ...overrides,
    })
    .returning({ id: schema.orders.id });

  return inserted.id;
}
