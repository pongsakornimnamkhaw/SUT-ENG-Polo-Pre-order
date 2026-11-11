"use client";

import React from "react";
import Link from "next/link";
import Image from "next/image";
import { usePathname } from "next/navigation";

export interface NavItem {
  id?: string | number;
  label: string;
  href: string;
  isActive?: boolean;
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
  { label: "สั่งจองเสื้อ", href: "/th/order/size" },
  { label: "คำสั่งซื้อของฉัน", href: "/th/orders" },
  { label: "คำถามที่พบบ่อย", href: "/th/faq" },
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
  logoHref = "/",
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

    // สำหรับเมนูหน้าแรก (Home) ต้องตรงกันแบบเป๊ะๆ เท่านั้น
    if (targetPath === "/") {
      return currentPath === "/";
    }

    // สำหรับเมนูอื่นๆ ต้องตรงกันเป๊ะ หรือเป็นหน้าย่อย (subpath)
    return currentPath === targetPath || currentPath.startsWith(`${targetPath}/`);
  };

  return (
    <header
      className={`sticky top-0 z-50 w-full h-[80px] bg-white border-b border-[#E6DDDA] flex items-center justify-between px-[120px] ${className}`}
    >
      {/* 1. Logo (Width: 176px, Height: 40px) */}
      <div className="w-[176px] h-[40px] flex items-center shrink-0">
        <Link href={logoHref} className="inline-flex items-center">
          {customLogo ? (
            customLogo
          ) : logoSrc ? (
            <Image
              src={logoSrc}
              alt={logoAlt}
              width={176}
              height={40}
              className="w-[176px] h-[40px] object-contain"
              priority
            />
          ) : (
            <div className="w-[176px] h-[40px] flex items-center justify-center bg-[#FAF7F5] rounded text-[#800020] font-heading font-semibold text-[15px] border border-[#E6DDDA]">
              {logoAlt}
            </div>
          )}
        </Link>
      </div>

      {/* 2. Navigation Links (Spacing: 36px, Height: 26px) */}
      <nav className="flex items-center gap-[36px] h-[26px]">
        {navItems.map((item, index) => {
          const isActive = isItemActive(item);
          return (
            <Link
              key={item.id ?? item.href ?? index}
              href={item.href}
              className={`text-[16px] leading-[26.4px] transition-colors ${
                isActive
                  ? "text-[#800020] font-semibold"
                  : "text-[#625B5D] font-medium hover:text-[#800020]"
              }`}
            >
              {item.label}
            </Link>
          );
        })}
      </nav>

      {/* 3. Actions (Spacing: 16px, Height: 46px) */}
      <div className="flex items-center gap-[16px] h-[46px]">
        {/* 3.1 Lang Toggle (Padding: 3px, Radius: 999px, Spacing: 2px, BG: #F3EEEC) */}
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

        {/* 3.2 User Pill (Padding: 6px 14px 6px 6px, Radius: 999px, Spacing: 10px, Border: #E6DDDA) */}
        <button
          type="button"
          onClick={onUserClick}
          className="flex items-center pl-[6px] pr-[14px] py-[6px] gap-[10px] rounded-full border border-[#E6DDDA] bg-transparent hover:bg-black/[0.02] transition-colors cursor-pointer"
        >
          {/* Avatar (Size: 32x32px, Radius: 999px, BG: #F7E9EC, Text: #800020, 14px SemiBold) */}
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

          {/* User Name (Font: 15px Medium, Leading: 24.75px, Color: #1E1A1B) */}
          <span className="text-[15px] leading-[24.75px] font-medium text-[#1E1A1B] whitespace-nowrap">
            {user.name}
          </span>

          {/* Chevron Icon (Size: 16x16px, Stroke: #625B5D, StrokeWidth: 1.8) */}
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
        </button>
      </div>
    </header>
  );
}