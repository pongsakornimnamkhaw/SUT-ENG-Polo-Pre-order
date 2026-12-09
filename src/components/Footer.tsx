import React from "react";
import Image from "next/image";
import { useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";

export interface FooterProps {
  logoSrc?: string;
  logoAlt?: string;
  customLogo?: React.ReactNode;

  /** Organization / Faculty title (Default: "สำนักวิชาวิศวกรรมศาสตร์") */
  title?: string;
  /** University / Subtitle (Default: "มหาวิทยาลัยเทคโนโลยีสุรนารี") */
  subtitle?: string;

  /** ที่อยู่ (ค่าเริ่มต้นมาจาก messages ที่ Footer.address: \n แบ่งบรรทัด, บรรทัดว่าง \n\n แบ่งกลุ่ม) */
  address?: string;
  /** Copyright statement (Default: "© 2569 Institute of Engineering, SUT") */
  copyright?: string;

  /** Additional CSS classes for the footer container */
  className?: string;
}

/** หัวข้อเล็กของแต่ละคอลัมน์: ตัวหนังสือสีทองอ่อน + แถบทองสั้นด้านล่าง */
function ColumnTitle({ children }: { children: React.ReactNode }) {
  return (
    <h3 className="font-heading font-semibold text-[14px] leading-[22px] text-gold-soft">
      {children}
      <span className="mt-2 block h-[2px] w-6 bg-gold" aria-hidden="true" />
    </h3>
  );
}

export default function Footer({
  logoSrc = "/ENGi Logo-Official.png",
  logoAlt = "Engineering Gear Logo",
  customLogo,
  title,
  subtitle,
  address,
  copyright,
  className = "", }: FooterProps) {
  // ข้อความเริ่มต้นมาจาก messages/th.json หรือ en.json ตามภาษาปัจจุบัน
  const t = useTranslations("Footer");
  const tNav = useTranslations("Header");
  // ที่อยู่แบ่ง 2 กลุ่มด้วยบรรทัดว่าง: กลุ่มแรก = หน่วยงาน/อาคาร, กลุ่มหลัง = ที่อยู่ไปรษณีย์
  const [orgLines = "", postalLines = ""] = (address ?? t("address")).split("\n\n");
  // ลิงก์เมนูหลัก (ชุดเดียวกับ Header + ประกาศความเป็นส่วนตัว PDPA)
  const navLinks = [
    { href: "/", label: tNav("home") },
    { href: "/order/size", label: tNav("order") },
    { href: "/orders", label: tNav("myOrders") },
    { href: "/privacy", label: t("privacyNotice") },
  ];

  return (
    // พื้นเลือดหมูเข้ม + แถบทองด้านบน (ลายเซ็นของระบบป้ายสำนักวิชา)
    <footer className={`relative w-full overflow-hidden bg-burgundy-deep text-white border-t-[4px] border-gold ${className}`}>
      {/* ตัวอักษร ENGi ใหญ่จาง ๆ ล้นขอบล่าง — ปิดท้ายหน้าเหมือนลายพื้นของ hero */}
      <span
        aria-hidden="true"
        className="pointer-events-none select-none absolute right-[-2%] bottom-[-0.32em] font-heading font-bold text-[180px] sm:text-[260px] lg:text-[320px] leading-none text-white/[0.04]"
      >
        ENGi
      </span>

      <div className="relative mx-auto w-full max-w-[1280px] px-6 sm:px-10 pt-12 lg:pt-16 pb-8">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-x-8 gap-y-10">
          {/* 1. ตราสำนักวิชา */}
          <div className="sm:col-span-2 lg:col-span-4 flex flex-col gap-5">
            <div className="flex items-center gap-4">
              <div className="w-[60px] h-[60px] sm:w-[68px] sm:h-[68px] rounded-full bg-white flex items-center justify-center shrink-0 overflow-hidden ring-4 ring-white/10">
                {customLogo ? (
                  customLogo
                ) : logoSrc ? (
                  <Image
                    src={logoSrc}
                    alt={logoAlt}
                    width={52}
                    height={52}
                    className="w-[46px] h-[46px] sm:w-[52px] sm:h-[52px] object-contain"
                  />
                ) : null}
              </div>
              <div className="flex flex-col gap-0.5 min-w-0">
                <h2 className="font-heading font-bold text-[19px] sm:text-[22px] leading-[1.3] text-white">
                  {title ?? t("title")}
                </h2>
                <p className="font-sans text-[13px] sm:text-[14px] leading-[1.6] text-white/70">
                  {subtitle ?? t("subtitle")}
                </p>
              </div>
            </div>
          </div>

          {/* 2. ที่ตั้ง: 2 กลุ่มวางคู่กัน */}
          <div className="sm:col-span-2 lg:col-span-6 flex flex-col gap-4">
            <ColumnTitle>{t("addressTitle")}</ColumnTitle>
            {/* whitespace-pre-line: ขึ้นบรรทัดใหม่ตาม \n ในข้อความแปล */}
            <address className="not-italic grid grid-cols-1 sm:grid-cols-[minmax(0,auto)_minmax(0,1fr)] gap-x-10 gap-y-3 font-sans text-[13px] sm:text-[14px] leading-[1.7] break-words whitespace-pre-line">
              <span className="font-medium text-white/90">{orgLines}</span>
              {postalLines && <span className="text-white/65">{postalLines}</span>}
            </address>
          </div>

          {/* 3. เมนู */}
          <nav className="sm:col-span-2 lg:col-span-2 flex flex-col gap-4" aria-label={t("menuTitle")}>
            <ColumnTitle>{t("menuTitle")}</ColumnTitle>
            <ul className="flex flex-col gap-2.5 sm:flex-row sm:flex-wrap sm:gap-x-8 lg:flex-col lg:gap-x-0">
              {navLinks.map((link) => (
                <li key={link.href}>
                  <Link
                    href={link.href}
                    className="group inline-flex items-center gap-2 font-sans text-[14px] leading-[1.6] text-white/80 transition-colors hover:text-white"
                  >
                    <svg
                      viewBox="0 0 16 16"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="1.8"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      className="size-3.5 text-gold transition-transform duration-200 group-hover:translate-x-0.5"
                      aria-hidden="true"
                    >
                      <path d="M6 3.5 10.5 8 6 12.5" />
                    </svg>
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
        </div>

        {/* 4. ลิขสิทธิ์ */}
        <div className="mt-12 lg:mt-14 pt-6 border-t border-white/10">
          <p className="font-sans text-[12px] sm:text-[13px] leading-[1.6] text-white/55">
            {copyright ?? t("copyright")}
          </p>
        </div>
      </div>
    </footer>
  );
}
