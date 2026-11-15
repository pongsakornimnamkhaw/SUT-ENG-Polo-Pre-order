import type { NextConfig } from "next";
import createNextIntlPlugin from "next-intl/plugin";

// บอก next-intl ว่าไฟล์โหลดข้อความแต่ละภาษาอยู่ที่ไหน
const withNextIntl = createNextIntlPlugin("./src/i18n/request.ts");

const nextConfig: NextConfig = {
  // PGlite (ฐานข้อมูลจำลองตอนพัฒนา) มีไฟล์ WebAssembly ต้องโหลดตรงจาก node_modules ห้ามรวมเข้า bundle
  serverExternalPackages: ["@electric-sql/pglite"],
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
