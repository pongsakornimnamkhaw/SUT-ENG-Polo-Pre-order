// ตั้งค่าภาษาและเส้นทางของ next-intl
import { defineRouting } from "next-intl/routing";

export const routing = defineRouting({
  // ภาษาที่เว็บรองรับ (ตัวแรกของ URL เช่น /th/orders, /en/orders)
  locales: ["th", "en"],
  // ภาษาเริ่มต้นเมื่อเดาภาษาผู้ใช้ไม่ได้
  defaultLocale: "th",
});

export type Locale = (typeof routing.locales)[number];
