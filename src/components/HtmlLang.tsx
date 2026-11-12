"use client";

// อัปเดต <html lang="..."> ให้ตรงกับภาษาปัจจุบันหลังกดสลับภาษา
// (ช่วยโปรแกรมอ่านหน้าจอและเบราว์เซอร์เลือกฟอนต์/การแปลได้ถูกภาษา)
import { useEffect } from "react";
import { useLocale } from "next-intl";

export default function HtmlLang() {
  const locale = useLocale();
  useEffect(() => {
    document.documentElement.lang = locale;
  }, [locale]);
  return null;
}
