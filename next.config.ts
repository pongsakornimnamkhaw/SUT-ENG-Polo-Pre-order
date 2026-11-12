import type { NextConfig } from "next";
import createNextIntlPlugin from "next-intl/plugin";

// บอก next-intl ว่าไฟล์โหลดข้อความแต่ละภาษาอยู่ที่ไหน
const withNextIntl = createNextIntlPlugin("./src/i18n/request.ts");

const nextConfig: NextConfig = {
  /* config options here */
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
