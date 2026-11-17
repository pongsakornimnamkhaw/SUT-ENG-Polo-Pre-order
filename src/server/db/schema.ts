// โครงสร้างตารางฐานข้อมูล PostgreSQL ของทั้งโปรเจกต์ (เขียนด้วย Drizzle ORM)
// แก้ไฟล์นี้แล้วต้องรัน `npm run db:generate` เพื่อสร้างไฟล์ SQL (migration) ใหม่ในโฟลเดอร์ drizzle/
import { sql } from "drizzle-orm";
import {
  check,
  customType,
  index,
  integer,
  jsonb,
  numeric,
  pgEnum,
  pgSequence,
  pgTable,
  text,
  timestamp,
  uuid,
} from "drizzle-orm/pg-core";

// ---------- ค่าที่เลือกได้ (enum) ----------

/** บทบาทผู้ใช้: นักศึกษา หรือ เจ้าหน้าที่ (แอดมิน) */
export const userRole = pgEnum("user_role", ["student", "admin"]);

/** สถานะคำสั่งซื้อ: รอตรวจสอบ / ตรวจสอบเสร็จสิ้น / ข้อมูลไม่ถูกต้อง */
export const orderStatus = pgEnum("order_status", ["pending", "verified", "rejected"]);

/** ไซซ์เสื้อ */
export const shirtSize = pgEnum("shirt_size", ["XS", "S", "M", "L", "XL", "2XL", "3XL", "4XL", "5XL", "6XL"]);

/**
 * การกระทำของแอดมินที่บันทึกลง admin_logs
 * ต้องการบันทึกการกระทำใหม่ → เพิ่มค่าในนี้ แล้วรัน `npm run db:generate`
 */
export const adminAction = pgEnum("admin_action", ["order_status_changed", "order_picked_up"]);

/** ตัวนับเลขคำสั่งซื้อ ใช้สร้างเลข ENG-000001, ENG-000002, ... ไม่ซ้ำกันแม้หลายคนสั่งพร้อมกัน */
export const orderNumberSeq = pgSequence("order_number_seq", { startWith: 1 });

/** ชนิดข้อมูลไฟล์ (bytea) สำหรับเก็บไฟล์สลิปไว้ในฐานข้อมูลโดยตรง */
const bytea = customType<{ data: Buffer }>({
  dataType() {
    return "bytea";
  },
});

const createdAt = () => timestamp("created_at", { withTimezone: true }).notNull().defaultNow();

// ---------- ตาราง ----------

/** ผู้ใช้ (นักศึกษาและเจ้าหน้าที่) */
export const users = pgTable("users", {
  id: uuid("id").primaryKey().defaultRandom(),
  /** รหัสนักศึกษา เช่น B6512345 (เจ้าหน้าที่ไม่มี) */
  studentId: text("student_id").unique(),
  email: text("email").notNull().unique(),
  fullName: text("full_name").notNull(),
  phone: text("phone"),
  /** รหัสผ่านที่เข้ารหัสแล้ว (ห้ามเก็บรหัสผ่านจริง) — ใช้ตอนทำระบบ Login */
  passwordHash: text("password_hash"),
  role: userRole("role").notNull().default("student"),
  createdAt: createdAt(),
});

/** คำสั่งซื้อ (1 คำสั่งซื้อ = เสื้อ 1 ไซซ์ หลายตัวได้) */
export const orders = pgTable(
  "orders",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    /** เลขคำสั่งซื้อที่แสดงให้ผู้ใช้เห็น เช่น ENG-000001 */
    orderNumber: text("order_number").notNull().unique(),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id),
    size: shirtSize("size").notNull(),
    quantity: integer("quantity").notNull(),
    /** ราคาต่อตัว (บาท) ณ ตอนสั่ง — เก็บไว้เผื่อราคาเปลี่ยนภายหลัง */
    unitPrice: integer("unit_price").notNull(),
    /** ยอดรวม (บาท) = unitPrice × quantity */
    totalAmount: integer("total_amount").notNull(),
    status: orderStatus("status").notNull().default("pending"),
    /** เหตุผลที่แอดมินปฏิเสธสลิปล่าสุด (มีค่าเฉพาะเมื่อ status = 'rejected') */
    rejectionReason: text("rejection_reason"),
    /** วันเวลาที่นักศึกษามารับเสื้อแล้ว (null = ยังไม่รับเสื้อ) */
    pickedUpAt: timestamp("picked_up_at", { withTimezone: true }),
    /** แอดมินที่กดส่งมอบเสื้อ */
    pickedUpBy: uuid("picked_up_by").references(() => users.id, { onDelete: "set null" }),
    createdAt: createdAt(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    check("orders_quantity_check", sql`${table.quantity} BETWEEN 1 AND 10`),
    index("orders_user_id_idx").on(table.userId),
    index("orders_status_idx").on(table.status),
  ]
);

/** สลิปการโอนเงิน (1 คำสั่งซื้อมีได้หลายสลิป เช่น ส่งใหม่หลังข้อมูลไม่ถูกต้อง — ใช้อันล่าสุด) */
export const slips = pgTable(
  "slips",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    orderId: uuid("order_id")
      .notNull()
      .references(() => orders.id, { onDelete: "cascade" }),
    /** วันเวลาที่โอนตามที่ผู้ใช้กรอก */
    transferredAt: timestamp("transferred_at", { withTimezone: true }).notNull(),
    /** ยอดเงินที่โอนตามที่ผู้ใช้กรอก (บาท, ทศนิยม 2 ตำแหน่ง) */
    amount: numeric("amount", { precision: 10, scale: 2 }).notNull(),
    /** รหัสธนาคาร เช่น kbank, scb (ชื่อธนาคารแต่ละภาษาอยู่ใน messages/*.json) */
    bankCode: text("bank_code").notNull(),
    fileName: text("file_name").notNull(),
    /** image/jpeg, image/png หรือ application/pdf */
    mimeType: text("mime_type").notNull(),
    fileSize: integer("file_size").notNull(),
    /** ตัวไฟล์สลิป — ห้าม select คอลัมน์นี้ตอนดึงรายการ (ไฟล์ใหญ่) ให้ดึงเฉพาะตอนเปิดดูรูป */
    fileData: bytea("file_data").notNull(),
    createdAt: createdAt(),
  },
  (table) => [index("slips_order_id_idx").on(table.orderId)]
);

/** การล็อกอิน (1 แถว = 1 เครื่อง/เบราว์เซอร์ที่ล็อกอินอยู่) */
export const sessions = pgTable(
  "sessions",
  {
    /** ค่า SHA-256 ของ token ใน cookie (ไม่เก็บ token จริง ถ้าฐานข้อมูลหลุดก็เอาไปใช้ล็อกอินไม่ได้) */
    id: text("id").primaryKey(),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
    createdAt: createdAt(),
  },
  (table) => [index("sessions_user_id_idx").on(table.userId)]
);

/** รายละเอียดของแต่ละประวัติ (เก็บเป็น jsonb) — ห้ามใส่ข้อมูลส่วนตัวของนักศึกษา */
export type AdminLogDetails = {
  /** เลขคำสั่งซื้อ เช่น ENG-000001 (เก็บไว้ด้วย เผื่อคำสั่งซื้อถูกลบภายหลัง) */
  orderNumber?: string;
  /** สถานะก่อนเปลี่ยน */
  from?: (typeof orderStatus.enumValues)[number];
  /** สถานะหลังเปลี่ยน */
  to?: (typeof orderStatus.enumValues)[number];
  /** สถานะการรับเสื้อหลังเปลี่ยน (true = รับเสื้อแล้ว, false = ยกเลิกการรับเสื้อ) */
  pickedUp?: boolean;
};

/**
 * ประวัติการทำงานของแอดมิน (1 แถว = 1 การกระทำ) — เขียนเพิ่มอย่างเดียว ห้ามแก้/ลบจากโค้ดแอป
 * admin_id ไม่ cascade: ลบบัญชีแอดมินที่มีประวัติไม่ได้ ประวัติจึงไม่หายไปพร้อมบัญชี
 */
export const adminLogs = pgTable(
  "admin_logs",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    /** แอดมินที่ทำรายการ */
    adminId: uuid("admin_id")
      .notNull()
      .references(() => users.id),
    /** ชื่อแอดมิน ณ ตอนที่ทำรายการ (เก็บสำเนาไว้ ถ้าเปลี่ยนชื่อหรือลบบัญชีภายหลัง ประวัติก็ยังอ่านรู้เรื่อง) — แถวเก่าก่อนมีคอลัมน์นี้เป็น null */
    adminName: text("admin_name"),
    action: adminAction("action").notNull(),
    /** คำสั่งซื้อที่เกี่ยวข้อง (ไม่บังคับ — การกระทำในอนาคตอาจไม่เกี่ยวกับคำสั่งซื้อ) */
    orderId: uuid("order_id").references(() => orders.id, { onDelete: "set null" }),
    /** รายละเอียด เช่น { orderNumber: "ENG-000001", from: "pending", to: "verified" } */
    details: jsonb("details").$type<AdminLogDetails>().notNull().default({}),
    createdAt: createdAt(),
  },
  (table) => [
    index("admin_logs_admin_id_idx").on(table.adminId),
    index("admin_logs_order_id_idx").on(table.orderId),
    index("admin_logs_created_at_idx").on(table.createdAt),
  ]
);

// ชนิดข้อมูล TypeScript ของแต่ละแถว ใช้ในโค้ดส่วนอื่นได้เลย
export type User = typeof users.$inferSelect;
export type Order = typeof orders.$inferSelect;
export type Slip = typeof slips.$inferSelect;
export type AdminLog = typeof adminLogs.$inferSelect;
export type AdminAction = (typeof adminAction.enumValues)[number];
