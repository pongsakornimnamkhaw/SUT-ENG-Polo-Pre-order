// Server Actions ของสลิปการโอนเงิน
// ใช้ฐานข้อมูลผ่าน: const db = await getDb();   (import { getDb, schema } from "@/server/db")
//
// ฟังก์ชันที่ต้องเขียน:
// 1. submitOrderWithSlip(formData) — เรียกจากหน้าอัปโหลดสลิปตอนกด "ยืนยันการสั่งจอง"
//    - ตรวจไฟล์อีกครั้งบนเซิร์ฟเวอร์ (JPG/PNG/PDF, ไม่เกิน 5 MB) และตรวจไซซ์/จำนวน
//    - บันทึกตาราง orders + slips ใน transaction เดียว (สำเร็จทั้งคู่ หรือไม่บันทึกเลย)
//    - เก็บตัวไฟล์ลงคอลัมน์ slips.file_data
//    (ใช้แทน addOrder() ใน src/lib/mockOrderStore.ts)
//    หมายเหตุ: Server Action รับข้อมูลได้ไม่เกิน 1 MB โดยค่าเริ่มต้น
//    ต้องตั้ง serverActions.bodySizeLimit ใน next.config.ts เป็นประมาณ "6mb" ก่อน
//
// และต้องมี Route Handler สำหรับให้แอดมินเปิดดูรูปสลิป เช่น src/app/api/slips/[id]/route.ts
// (ดึง file_data + mime_type แล้วส่งกลับเป็นไฟล์ — ต้องเช็คว่าเป็นแอดมินก่อนเมื่อมีระบบ Login)
"use server";

export {};
