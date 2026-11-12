// Proxy (ชื่อเดิมใน Next.js รุ่นก่อนคือ middleware) ทำงานก่อนทุกหน้า
// หน้าที่: ใส่ /th หรือ /en ให้ URL ที่ไม่มีภาษา และพาคนที่เข้าเว็บที่ "/" ไปหน้า Login
import createMiddleware from "next-intl/middleware";
import { NextRequest, NextResponse } from "next/server";
import { routing } from "./i18n/routing";

const handleI18nRouting = createMiddleware(routing);

export default function proxy(request: NextRequest) {
  if (request.nextUrl.pathname === "/") {
    // ถ้าเคยเลือกภาษาไว้ (next-intl จำไว้ใน cookie) ให้ใช้ภาษานั้น ไม่งั้นใช้ภาษาไทย
    const saved = request.cookies.get("NEXT_LOCALE")?.value;
    const locale = routing.locales.find((l) => l === saved) ?? routing.defaultLocale;
    return NextResponse.redirect(new URL(`/${locale}/login`, request.url));
  }
  return handleI18nRouting(request);
}

export const config = {
  // ทำงานทุกหน้า ยกเว้น api, ไฟล์ระบบของ Next.js และไฟล์ที่มีนามสกุล (รูป, ไอคอน)
  matcher: "/((?!api|trpc|_next|_vercel|.*\\..*).*)",
};
