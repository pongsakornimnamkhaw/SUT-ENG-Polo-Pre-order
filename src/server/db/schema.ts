// โครงสร้างตารางฐานข้อมูล PostgreSQL ของทั้งโปรเจกต์ (เขียนด้วย Drizzle ORM)
// แก้ไฟล์นี้แล้วต้องรัน `npm run db:generate` เพื่อสร้างไฟล์ SQL (migration) ใหม่ในโฟลเดอร์ drizzle/
import { sql } from "drizzle-orm";
import {
  boolean,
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

/** ขอบเขตสิทธิ์ของแอดมินทั่วไป: finance = หน้าภาพรวม/การเงิน, pickup = หน้ารับเสื้อ/จัดส่ง */
export const adminScope = pgEnum("admin_scope", ["finance", "pickup"]);

/**
 * สถานะคำสั่งซื้อ: รอตรวจสอบ / ตรวจสอบเสร็จสิ้น / ข้อมูลไม่ถูกต้อง / ยกเลิกแล้ว
 * cancelled = นักศึกษายกเลิกเอง (ทำได้ก่อนแอดมินอนุมัติ) — ไม่นับเป็นยอดสั่งผลิต แต่เก็บไว้ให้แอดมินดูสลิปเพื่อคืนเงิน
 */
export const orderStatus = pgEnum("order_status", ["pending", "verified", "rejected", "cancelled"]);

/** ไซซ์เสื้อ */
export const shirtSize = pgEnum("shirt_size", ["XS", "S", "M", "L", "XL", "2XL", "3XL", "4XL", "5XL", "6XL"]);

/** วิธีรับเสื้อ: รับด้วยตนเองที่สำนักวิชาฯ หรือ จัดส่งทางพัสดุ */
export const deliveryMethod = pgEnum("delivery_method", ["pickup", "shipping"]);

/**
 * การกระทำของแอดมินที่บันทึกลง admin_logs
 * ต้องการบันทึกการกระทำใหม่ → เพิ่มค่าในนี้ แล้วรัน `npm run db:generate`
 */
export const adminAction = pgEnum("admin_action", [
  "order_status_changed",
  "order_picked_up",
  "order_shipped",
  /** super admin สร้างบัญชีแอดมินใหม่ */
  "admin_created",
  /** super admin ถอนสิทธิ์แอดมิน */
  "admin_removed",
  /** super admin เปลี่ยนขอบเขตสิทธิ์แอดมิน (finance ↔ pickup) */
  "admin_role_changed",
  /** super admin แก้ไขคำสั่งซื้อโดยตรง (ไซซ์ จำนวน สถานะ การรับเสื้อ) */
  "order_edited",
  /** super admin ตั้งวันเปิด/ปิดรับจอง */
  "order_window_changed",
]);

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
  /** ขอบเขตสิทธิ์ของแอดมินทั่วไป: finance หรือ pickup (null สำหรับ student และ super admin) */
  adminScope: adminScope("admin_scope"),
  /**
   * super admin = แอดมินที่จัดการแอดมินคนอื่นได้ ดูประวัติการทำงาน และแก้ไขคำสั่งซื้อได้
   * มีความหมายเฉพาะเมื่อ role = 'admin' (ตั้งค่าด้วย npm run admin:make -- อีเมล --super)
   */
  isSuperAdmin: boolean("is_super_admin").notNull().default(false),
  /** true = ต้องเปลี่ยนรหัสผ่านก่อนใช้งาน (บัญชีแอดมินที่ super admin สร้างพร้อมรหัสเริ่มต้น) */
  mustChangePassword: boolean("must_change_password").notNull().default(false),
  /** วันเวลาที่ยืนยันอีเมลด้วย OTP แล้ว (null = ยังไม่ยืนยัน) — ใช้เมื่อเปิดระบบส่งอีเมล (ตั้งค่า SMTP) */
  emailVerifiedAt: timestamp("email_verified_at", { withTimezone: true }),
  createdAt: createdAt(),
});

/**
 * รหัส OTP ยืนยันอีเมล (1 ผู้ใช้มีรหัสที่ใช้ได้แค่ตัวล่าสุด)
 * เก็บเฉพาะค่า hash ของรหัส ไม่เก็บรหัสจริง
 */
export const emailOtps = pgTable(
  "email_otps",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    codeHash: text("code_hash").notNull(),
    expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
    /** จำนวนครั้งที่กรอกผิด (ครบกำหนด = ต้องขอรหัสใหม่) */
    attempts: integer("attempts").notNull().default(0),
    createdAt: createdAt(),
  },
  (table) => [index("email_otps_user_id_idx").on(table.userId)]
);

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
    /** วิธีรับเสื้อ: "pickup" (รับด้วยตนเอง) หรือ "shipping" (จัดส่งพัสดุ) */
    deliveryMethod: deliveryMethod("delivery_method").notNull().default("pickup"),
    /** ค่าจัดส่ง (บาท) ณ ตอนสั่ง — เก็บไว้เผื่อปรับราคาค่าจัดส่งในอนาคต (รับเอง = 0) */
    shippingFee: integer("shipping_fee").notNull().default(0),
    /** ยอดรวมสุทธิ (บาท) = (unitPrice × quantity) + shippingFee */
    totalAmount: integer("total_amount").notNull(),
    status: orderStatus("status").notNull().default("pending"),
    /** เหตุผลที่แอดมินปฏิเสธสลิปล่าสุด (มีค่าเฉพาะเมื่อ status = 'rejected') */
    rejectionReason: text("rejection_reason"),
    /** ข้อมูลผู้รับและที่อยู่จัดส่งพัสดุ (มีค่าเมื่อ deliveryMethod = 'shipping') */
    recipientName: text("recipient_name"),
    recipientPhone: text("recipient_phone"),
    shippingAddress: text("shipping_address"),
    shippingPostalCode: text("shipping_postal_code"),
    /** เลขพัสดุ (Tracking Number) ที่แอดมินบันทึกเมื่อจัดส่งแล้ว */
    trackingNumber: text("tracking_number"),
    /** วันเวลาที่แอดมินกดยืนยันการจัดส่งพัสดุ (null = ยังไม่จัดส่ง) */
    shippedAt: timestamp("shipped_at", { withTimezone: true }),
    /** แอดมินที่กดยืนยันการจัดส่งพัสดุ */
    shippedBy: uuid("shipped_by").references(() => users.id, { onDelete: "set null" }),
    /** วันเวลาที่นักศึกษามารับเสื้อแล้ว (null = ยังไม่รับเสื้อ) */
    pickedUpAt: timestamp("picked_up_at", { withTimezone: true }),
    /** แอดมินที่กดส่งมอบเสื้อ */
    pickedUpBy: uuid("picked_up_by").references(() => users.id, { onDelete: "set null" }),
    /** วันเวลาที่นักศึกษายกเลิกคำสั่งซื้อ (มีค่าเฉพาะเมื่อ status = 'cancelled') */
    cancelledAt: timestamp("cancelled_at", { withTimezone: true }),
    createdAt: createdAt(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    check("orders_quantity_check", sql`${table.quantity} BETWEEN 1 AND 10`),
    index("orders_user_id_idx").on(table.userId),
    index("orders_status_idx").on(table.status),
    index("orders_delivery_method_idx").on(table.deliveryMethod),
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
  /** วันเปิด/ปิดรับจองใหม่ (order_window_changed) เป็น ISO string หรือ null = ไม่กำหนด */
  opensAt?: string | null;
  closesAt?: string | null;
  /** สถานะก่อนเปลี่ยน */
  from?: (typeof orderStatus.enumValues)[number];
  /** สถานะหลังเปลี่ยน */
  to?: (typeof orderStatus.enumValues)[number];
  /** สถานะการรับเสื้อหลังเปลี่ยน (true = รับเสื้อแล้ว, false = ยกเลิกการรับเสื้อ) */
  pickedUp?: boolean;
  /** สถานะการจัดส่งพัสดุหลังเปลี่ยน (true = จัดส่งแล้ว, false = ยกเลิกการจัดส่ง) */
  shipped?: boolean;
  /** เลขพัสดุที่บันทึกหรือแก้ไข (มีค่าเมื่อ action = 'order_shipped' และ shipped = true) */
  trackingNumber?: string;
  /** บัญชีแอดมินที่ถูกสร้าง/ถอนสิทธิ์/เปลี่ยนสิทธิ์ (admin_created, admin_removed, admin_role_changed) — เป็นข้อมูลของเจ้าหน้าที่ ไม่ใช่นักศึกษา */
  targetName?: string;
  targetEmail?: string;
  /** ขอบเขตสิทธิ์แอดมินตอนสร้าง (admin_created) หรือตอนเปลี่ยนสิทธิ์ (admin_role_changed) */
  adminScope?: (typeof adminScope.enumValues)[number];
  fromScope?: (typeof adminScope.enumValues)[number];
  toScope?: (typeof adminScope.enumValues)[number];
  /** ค่าที่เปลี่ยนในการแก้ไขคำสั่งซื้อ (order_edited) เช่น { quantity: { from: 1, to: 2 } } */
  changes?: Record<string, { from: string | number | boolean | null; to: string | number | boolean | null }>;
  /** หมายเหตุ/เหตุผลที่ super admin กรอกตอนแก้ไขคำสั่งซื้อ */
  note?: string;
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

/**
 * การล็อกอินที่ไม่สำเร็จ ใช้จำกัดการเดารหัสผ่าน (ผิดเกินกำหนดในช่วงเวลาหนึ่ง → ล็อกชั่วคราว)
 * identifier = อีเมลหรือรหัสนักศึกษาที่กรอก (ตัวพิมพ์เล็ก) — ล็อกอินสำเร็จแล้วจะลบแถวของบัญชีนั้นทิ้ง
 */
export const loginAttempts = pgTable(
  "login_attempts",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    identifier: text("identifier").notNull(),
    createdAt: createdAt(),
  },
  (table) => [index("login_attempts_identifier_idx").on(table.identifier, table.createdAt)]
);

/**
 * การตั้งค่าของระบบ (มีแถวเดียว id = 'main')
 * orderOpensAt / orderClosesAt = ช่วงเปิดรับจอง (null = ไม่จำกัดฝั่งนั้น) — super admin ตั้งได้จากหน้าเว็บ
 */
export const appSettings = pgTable("app_settings", {
  id: text("id").primaryKey(),
  orderOpensAt: timestamp("order_opens_at", { withTimezone: true }),
  orderClosesAt: timestamp("order_closes_at", { withTimezone: true }),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  updatedBy: uuid("updated_by").references(() => users.id, { onDelete: "set null" }),
});

// ชนิดข้อมูล TypeScript ของแต่ละแถว ใช้ในโค้ดส่วนอื่นได้เลย
export type User = typeof users.$inferSelect;
export type Order = typeof orders.$inferSelect;
export type Slip = typeof slips.$inferSelect;
export type AdminLog = typeof adminLogs.$inferSelect;
export type AdminAction = (typeof adminAction.enumValues)[number];
