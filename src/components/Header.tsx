"use client";

import React, { useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { usePathname } from "next/navigation";

export interface NavItem {
  id?: string | number;
  label: string;
  href: string;
  isActive?: boolean;
  /** path เพิ่มเติม (ไม่มี locale) ที่ให้นับว่าเมนูนี้ active ด้วย เช่น หน้าชำระเงินของคำสั่งซื้อ */
  activePatterns?: RegExp[];
}

export interface LanguageOption {
  code: string;
  label: string;
}

export interface UserProfile {
  name: string;
  avatarText?: string;
  avatarUrl?: string;
}

export interface HeaderProps {
  logoSrc?: string;
  logoAlt?: string;
  logoHref?: string;
  customLogo?: React.ReactNode;

  /** Navigation items */
  navItems?: NavItem[];

  /** Currently selected language code (default: "TH") */
  currentLocale?: string;
  /** Available languages list */
  languages?: LanguageOption[];
  /** Callback when user changes language */
  onLocaleChange?: (locale: string) => void;

  /** User profile information */
  user?: UserProfile;
  /** Callback when user profile pill is clicked */
  onUserClick?: () => void;

  /** Custom chevron icon element */
  customChevronIcon?: React.ReactNode;

  /** Additional CSS classes for the header container */
  className?: string;
}

const DEFAULT_NAV_ITEMS: NavItem[] = [
  { label: "หน้าแรก", href: "/th" },
  {
    label: "สั่งจองเสื้อ",
    href: "/th/order/size",
    // หน้าชำระเงินและอัปโหลดสลิปเป็นขั้นตอนของการสั่งจองเสื้อ
    activePatterns: [/^\/order(\/|$)/, /^\/orders\/[^/]+\/(payment|slip)$/],
  },
  { label: "คำสั่งซื้อของฉัน", href: "/th/orders" },
];

const DEFAULT_LANGUAGES: LanguageOption[] = [
  { code: "TH", label: "TH" },
  { code: "EN", label: "EN" },
];

const DEFAULT_USER: UserProfile = {
  name: "ทดสอบ UI",
  avatarText: "U",
};

export default function Header({
  logoSrc = "/ENGi Lettermark-TH-Burgundy.png",
  logoAlt = "SUT Engineering Polo",
  logoHref = "/th",
  customLogo,
  navItems = DEFAULT_NAV_ITEMS,
  currentLocale = "TH",
  languages = DEFAULT_LANGUAGES,
  onLocaleChange,
  user = DEFAULT_USER,
  onUserClick,
  customChevronIcon,
  className = "",
}: HeaderProps) {
  const pathname = usePathname();
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);

  // ฟังก์ชันตัด locale prefix (/th, /en) ออกเพื่อเทียบ path กลางได้อย่างแม่นยำ
  const normalizePath = (path: string | undefined | null) => {
    if (!path) return "/";
    const stripped = path
      .replace(/^\/(th|en)(\/|$)/, "/$2")
      .replace(/\/+/g, "/")
      .replace(/\/+$/, "");
    return stripped === "" ? "/" : stripped;
  };

  const isItemActive = (item: NavItem) => {
    // หากมี prop isActive กำหนดมาเจาะจง ให้ใช้ค่านั้น
    if (item.isActive !== undefined) {
      return item.isActive;
    }

    const currentPath = normalizePath(pathname);
    const targetPath = normalizePath(item.href);

    // ถ้ามี path ใดในรายการอื่นจับคู่ได้แบบเฉพาะเจาะจง ให้เมนูนั้นได้ active ไป
    if (item.activePatterns?.some((re) => re.test(currentPath))) {
      return true;
    }
    const claimedByOther = navItems.some(
      (other) => other !== item && other.activePatterns?.some((re) => re.test(currentPath))
    );
    if (claimedByOther) {
      return false;
    }

    // สำหรับเมนูหน้าแรก (Home) ต้องตรงกันแบบเป๊ะๆ เท่านั้น
    if (targetPath === "/") {
      return currentPath === "/";
    }

    // สำหรับเมนูอื่นๆ ต้องตรงกันเป๊ะ หรือเป็นหน้าย่อย (subpath)
    return currentPath === targetPath || currentPath.startsWith(`${targetPath}/`);
  };

  const renderLangToggle = () => (
    <div className="flex items-center p-[3px] gap-[2px] rounded-full bg-[#F3EEEC]">
      {languages.map((lang) => {
        const isSelected =
          lang.code.toUpperCase() === currentLocale.toUpperCase();
        return (
          <button
            key={lang.code}
            type="button"
            onClick={() => onLocaleChange?.(lang.code)}
            className={`px-[12px] py-[5px] rounded-full text-[13px] leading-[21.45px] font-semibold transition-colors cursor-pointer ${
              isSelected
                ? "bg-[#800020] text-white"
                : "bg-transparent text-[#625B5D] hover:text-[#1E1A1B]"
            }`}
          >
            {lang.label}
          </button>
        );
      })}
    </div>
  );

  return (
    <header
      className={`sticky top-0 z-50 w-full bg-white border-b border-[#E6DDDA] ${className}`}
    >
      <div className="w-full h-[68px] lg:h-[80px] flex items-center justify-between px-4 sm:px-6 md:px-10 lg:px-[60px] xl:px-[120px]">
        {/* 1. Logo (Mobile: 140x32px, Desktop: 176x40px) */}
        <div className="w-[140px] sm:w-[160px] lg:w-[176px] h-[32px] lg:h-[40px] flex items-center shrink-0">
          <Link href={logoHref} className="inline-flex items-center w-full h-full">
            {customLogo ? (
              customLogo
            ) : logoSrc ? (
              <Image
                src={logoSrc}
                alt={logoAlt}
                width={176}
                height={40}
                className="w-full h-full object-contain object-left"
                priority
              />
            ) : (
              <div className="w-full h-full flex items-center justify-center bg-[#FAF7F5] rounded text-[#800020] font-heading font-semibold text-[14px] lg:text-[15px] border border-[#E6DDDA]">
                {logoAlt}
              </div>
            )}
          </Link>
        </div>

        {/* 2. Desktop Navigation Links (แสดงเฉพาะจอ lg ขึ้นไป) */}
        <nav className="hidden lg:flex items-center gap-[24px] xl:gap-[36px] h-[26px]">
          {navItems.map((item, index) => {
            const isActive = isItemActive(item);
            return (
              <Link
                key={item.id ?? item.href ?? index}
                href={item.href}
                className={`text-[15px] xl:text-[16px] leading-[26.4px] whitespace-nowrap transition-colors ${
                  isActive
                    ? "text-[#800020] font-semibold underline decoration-2 underline-offset-[8px]"
                    : "text-[#625B5D] font-medium hover:text-[#800020]"
                }`}
              >
                {item.label}
              </Link>
            );
          })}
        </nav>

        {/* 3. Actions & Mobile Hamburger Button */}
        <div className="flex items-center gap-[8px] sm:gap-[12px] lg:gap-[16px] h-[46px]">
          {/* 3.1 Lang Toggle (แสดงบนแท็บเล็ตและเดสก์ท็อป, มือถือซ่อนไปอยู่ในเมนู) */}
          <div className="hidden sm:block">{renderLangToggle()}</div>

          {/* 3.2 User Pill */}
          <button
            type="button"
            onClick={onUserClick}
            className="flex items-center p-[4px] sm:pl-[6px] sm:pr-[14px] sm:py-[6px] gap-[10px] rounded-full border border-[#E6DDDA] bg-transparent hover:bg-black/[0.02] transition-colors cursor-pointer"
          >
            {/* Avatar (Size: 32x32px) */}
            <div className="w-[32px] h-[32px] rounded-full bg-[#F7E9EC] text-[#800020] text-[14px] leading-[23.1px] font-semibold flex items-center justify-center shrink-0 overflow-hidden">
              {user.avatarUrl ? (
                <Image
                  src={user.avatarUrl}
                  alt={user.name}
                  width={32}
                  height={32}
                  className="w-full h-full object-cover"
                />
              ) : (
                <span>
                  {user.avatarText ?? (user.name ? user.name.charAt(0) : "ส")}
                </span>
              )}
            </div>

            {/* User Name (ซ่อนบนมือถือเล็กมากๆ เพื่อกันล้นจอ แสดงในเมนูแทน) */}
            <span className="hidden sm:inline text-[15px] leading-[24.75px] font-medium text-[#1E1A1B] whitespace-nowrap">
              {user.name}
            </span>

            {/* Chevron Icon */}
            <span className="hidden sm:inline-flex">
              {customChevronIcon ? (
                customChevronIcon
              ) : (
                <svg
                  width="16"
                  height="16"
                  viewBox="0 0 16 16"
                  fill="none"
                  xmlns="http://www.w3.org/2000/svg"
                  className="shrink-0"
                  aria-hidden="true"
                >
                  <path
                    d="M4 6.5L8 10.5L12 6.5"
                    stroke="#625B5D"
                    strokeWidth="1.8"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </svg>
              )}
            </span>
          </button>

          {/* 3.3 Mobile / Tablet Hamburger Toggle Button (< lg) */}
          <button
            type="button"
            onClick={() => setIsMobileMenuOpen((prev) => !prev)}
            aria-expanded={isMobileMenuOpen}
            aria-label={isMobileMenuOpen ? "ปิดเมนู" : "เปิดเมนู"}
            className="lg:hidden flex items-center justify-center w-[40px] h-[40px] rounded-[10px] border border-[#E6DDDA] bg-white text-[#1E1A1B] hover:bg-[#FAF7F5] transition-colors cursor-pointer shrink-0"
          >
            {isMobileMenuOpen ? (
              <svg
                width="20"
                height="20"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <line x1="18" y1="6" x2="6" y2="18" />
                <line x1="6" y1="6" x2="18" y2="18" />
              </svg>
            ) : (
              <svg
                width="20"
                height="20"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <line x1="3" y1="6" x2="21" y2="6" />
                <line x1="3" y1="12" x2="21" y2="12" />
                <line x1="3" y1="18" x2="21" y2="18" />
              </svg>
            )}
          </button>
        </div>
      </div>

      {/* 4. Mobile & Tablet Dropdown Menu (< lg) */}
      {isMobileMenuOpen && (
        <div className="lg:hidden absolute top-full left-0 right-0 bg-white border-b border-[#E6DDDA] shadow-lg px-4 sm:px-6 md:px-10 py-4 flex flex-col gap-3">
          <nav className="flex flex-col gap-1" aria-label="เมนูหลัก">
            {navItems.map((item, index) => {
              const isActive = isItemActive(item);
              return (
                <Link
                  key={item.id ?? item.href ?? index}
                  href={item.href}
                  onClick={() => setIsMobileMenuOpen(false)}
                  className={`px-4 py-3 rounded-[10px] text-[15px] leading-[24px] transition-colors ${
                    isActive
                      ? "bg-[#F7E9EC] text-[#800020] font-semibold"
                      : "text-[#625B5D] font-medium hover:bg-[#FAF7F5] hover:text-[#800020]"
                  }`}
                >
                  {item.label}
                </Link>
              );
            })}
          </nav>

          {/* แถบเปลี่ยนภาษาและชื่อผู้ใช้สำหรับหน้าจอมือถือขนาดเล็ก (< sm) */}
          <div className="sm:hidden flex items-center justify-between pt-3 border-t border-[#E6DDDA]">
            <span className="text-[14px] font-medium text-[#1E1A1B]">
              {user.name}
            </span>
            {renderLangToggle()}
          </div>
        </div>
      )}
    </header>
  );
}