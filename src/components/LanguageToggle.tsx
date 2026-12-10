"use client";

// ปุ่มสลับภาษา TH / EN (ใช้ทั้งใน Header และหน้า Login/สมัครสมาชิก)
import { useTransition } from "react";
import { useLocale, useTranslations } from "next-intl";
import { usePathname, useRouter } from "@/i18n/navigation";
import { routing, type Locale } from "@/i18n/routing";

export default function LanguageToggle({ className = "" }: { className?: string }) {
  const t = useTranslations("LanguageToggle");
  const locale = useLocale();
  const router = useRouter();
  const pathname = usePathname(); // path ที่ไม่มี /th หรือ /en เช่น /orders/ENG-000001/payment
  const [isPending, startTransition] = useTransition();

  function changeLocale(nextLocale: Locale) {
    if (nextLocale === locale) return;
    // เก็บ ?size=..&qty=.. ไว้ด้วย ไม่งั้นหน้าชำระเงินจะลืมไซซ์ที่เลือก
    const search = window.location.search;
    startTransition(() => {
      router.replace(pathname + search, { locale: nextLocale });
    });
  }

  return (
    <div
      role="group"
      aria-label={t("label")}
      className={`flex items-center p-[3px] gap-[2px] rounded-full bg-surface-sunken ${isPending ? "opacity-60" : ""} ${className}`}
    >
      {routing.locales.map((code) => {
        const isSelected = code === locale;
        return (
          <button
            key={code}
            type="button"
            onClick={() => changeLocale(code)}
            aria-pressed={isSelected}
            lang={code}
            className={`px-[12px] py-[5px] rounded-full font-heading text-[13px] leading-[21px] font-semibold transition-colors cursor-pointer ${
              isSelected
                ? "bg-burgundy text-white shadow-sm"
                : "bg-transparent text-ink-soft hover:text-ink"
            }`}
          >
            {code.toUpperCase()}
          </button>
        );
      })}
    </div>
  );
}
