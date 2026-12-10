import type { NextConfig } from "next";
import createNextIntlPlugin from "next-intl/plugin";

// บอก next-intl ว่าไฟล์โหลดข้อความแต่ละภาษาอยู่ที่ไหน
const withNextIntl = createNextIntlPlugin("./src/i18n/request.ts");

const nextConfig: NextConfig = {
  // PGlite (ฐานข้อมูลจำลองตอนพัฒนา) มีไฟล์ WebAssembly ต้องโหลดตรงจาก node_modules ห้ามรวมเข้า bundle
  // exceljs ใช้โมดูลของ Node.js หลายตัว ให้โหลดตรงจาก node_modules เช่นกัน
  serverExternalPackages: ["@electric-sql/pglite", "exceljs"],
  // ให้ลิงก์ทดสอบจาก npm run tunnel (https://xxxx.trycloudflare.com) ใช้ระบบเบื้องหลังของโหมด dev ได้
  // ถ้าไม่ใส่ Next.js จะตอบ "Unauthorized" ใส่การเชื่อมต่อรีโหลดหน้าอัตโนมัติ (มีผลเฉพาะ npm run dev)
  allowedDevOrigins: ["*.trycloudflare.com"],
  experimental: {
    serverActions: {
      // ส่งไฟล์สลิปได้สูงสุด 5 MB (+ ข้อมูลฟอร์ม) — ค่าเริ่มต้นของ Next.js คือ 1 MB
      bodySizeLimit: "6mb",
    },
  },
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default withNextIntl(nextConfig);
