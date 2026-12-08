// Layout ของทุกหน้าที่อยู่ใต้ /th หรือ /en
// Layout นี้ถูกวาดใหม่ทุกครั้งที่ภาษาใน URL เปลี่ยน จึงต้องเป็นที่วางตัวส่งข้อความแปล
// (ถ้าวางไว้ที่ app/layout.tsx กดสลับภาษาแล้วข้อความจะยังเป็นภาษาเดิม จนกว่าจะรีเฟรช)
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { hasLocale, NextIntlClientProvider } from "next-intl";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { routing } from "@/i18n/routing";
import HtmlLang from "@/components/HtmlLang";
import { CurrentUserProvider } from "@/components/CurrentUserProvider";
import { getCurrentUser, needsEmailVerification } from "@/server/auth/session";

// ชื่อแท็บและคำอธิบายเว็บ เปลี่ยนตามภาษา
export async function generateMetadata({ params }: LayoutProps<"/[locale]">): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "Metadata" });
  return {
    title: t("title"),
    description: t("description"),
    // ไม่ให้ Safari (iPhone/iPad) แปลงที่อยู่/เบอร์โทร/อีเมลเป็นลิงก์เอง (จะขีดเส้นประใต้ข้อความ)
    // จุดที่ต้องการให้กดโทร/ส่งเมลได้ ใช้ลิงก์ tel: / mailto: ที่เขียนไว้เองอยู่แล้ว
    formatDetection: { telephone: false, address: false, email: false },
  };
}

export default async function LocaleLayout({ children, params }: LayoutProps<"/[locale]">) {
  const { locale } = await params;
  // ภาษาที่ไม่รองรับ เช่น /fr/... ให้ขึ้นหน้า 404
  if (!hasLocale(routing.locales, locale)) {
    notFound();
  }
  setRequestLocale(locale);

  // ผู้ใช้ที่ล็อกอินอยู่ (อ่านจาก cookie) ส่งต่อให้ Header แสดงชื่อ/ปุ่มออกจากระบบ
  const user = await getCurrentUser();
  const userInfo = user
    ? {
        fullName: user.fullName,
        email: user.email,
        studentId: user.studentId,
        phone: user.phone ?? null,
        role: user.role,
        adminScope: user.adminScope,
        isSuperAdmin: user.isSuperAdmin,
        needsEmailVerification: needsEmailVerification(user),
      }
    : null;

  return (
    // ส่งข้อความแปลของภาษานี้ให้ Client Component ทุกตัวใช้ useTranslations ได้
    <NextIntlClientProvider>
      <CurrentUserProvider user={userInfo}>
        <HtmlLang />
        {children}
      </CurrentUserProvider>
    </NextIntlClientProvider>
  );
}