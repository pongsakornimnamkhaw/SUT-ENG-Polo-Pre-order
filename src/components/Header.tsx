"use client";

import React, { useState } from "react";
import Image from "next/image";
import { useTranslations } from "next-intl";
// Link/usePathname ของ next-intl: ใส่ /th หรือ /en ให้เอง และคืน path ที่ไม่มีภาษา
import { Link, usePathname } from "@/i18n/navigation";
import LanguageToggle from "@/components/LanguageToggle";
import { useCurrentUser } from "@/components/CurrentUserProvider";
import { logout } from "@/server/actions/auth";
import { getDefaultAdminHome, isAdminUser } from "@/lib/permissions";

export interface NavItem {
  id?: string | number;
  label: string;
  href: string;
  isActive?: boolean;
  /** path เพิ่มเติม (ไม่มี locale) ที่ให้นับว่าเมนูนี้ active ด้วย เช่น หน้าชำระเงินของคำสั่งซื้อ */
  activePatterns?: RegExp[];
}

export interface UserProfile {
  name: string;
  email?: string;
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

  /** User profile information */
  user?: UserProfile;
  /** Callback when user profile pill is clicked */
  onUserClick?: () => void;

  /** Custom chevron icon element */
  customChevronIcon?: React.ReactNode;

  /** Additional CSS classes for the header container */
  className?: string;
}

// เมนูหลัก (เขียน path โดยไม่ต้องมี /th หรือ /en — Link จะเติมให้ตามภาษาปัจจุบัน)
function getDefaultNavItems(t: (key: "home" | "order" | "myOrders") => string): NavItem[] {
  return [
    { label: t("home"), href: "/" },
    {
      label: t("order"),
      href: "/order/size",
      // หน้าชำระเงินและอัปโหลดสลิปเป็นขั้นตอนของการสั่งจองเสื้อ
      activePatterns: [/^\/order(\/|$)/, /^\/orders\/[^/]+\/(payment|slip)$/],
    },
    { label: t("myOrders"), href: "/orders" },
  ];
}

export default function Header({
  logoSrc = "/ENGi Lettermark-TH-Burgundy.png",
  logoAlt = "SUT Engineering Polo",
  logoHref = "/",
  customLogo,
  navItems: navItemsProp,
  user: userProp,
  onUserClick,
  customChevronIcon,
  className = "",
}: HeaderProps) {
  const t = useTranslations("Header");
  const navItems = navItemsProp ?? getDefaultNavItems(t);
  // ผู้ใช้ที่ล็อกอินอยู่ (มาจาก CurrentUserProvider ใน [locale]/layout.tsx) — null = ยังไม่ล็อกอิน
  const currentUser = useCurrentUser();
  const showAdminLink = isAdminUser(currentUser);
  const adminHref = getDefaultAdminHome(currentUser);
  const showVerifyEmail = Boolean(currentUser?.needsEmailVerification);
  const user: UserProfile | null =
    userProp ?? (currentUser ? { name: currentUser.fullName, email: currentUser.email } : null);
  const pathname = usePathname();
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [isUserMenuOpen, setIsUserMenuOpen] = useState(false);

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

  const showVerifyBanner = showVerifyEmail && normalizePath(pathname) !== "/verify-email";

  return (
    <header
      className={`sticky top-0 z-50 w-full bg-white border-b border-line shadow-[0_1px_0_rgba(27,22,23,0.02),0_8px_24px_-20px_rgba(27,22,23,0.25)] ${className}`}
    >
      <div className="mx-auto w-full max-w-[1280px] h-[68px] lg:h-[80px] flex items-center justify-between px-4 sm:px-6 md:px-10">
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
              <div className="w-full h-full flex items-center justify-center bg-page rounded text-burgundy font-heading font-semibold text-[14px] lg:text-[15px] border border-line">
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
                aria-current={isActive ? "page" : undefined}
                className={`relative font-heading text-[15px] xl:text-[16px] leading-[26px] whitespace-nowrap transition-colors after:absolute after:inset-x-0 after:-bottom-[27px] after:h-[3px] after:rounded-t-full after:transition-colors ${
                  isActive
                    ? "text-burgundy font-semibold after:bg-burgundy"
                    : "text-ink-soft font-medium hover:text-burgundy after:bg-transparent hover:after:bg-line-strong"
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
          <div className="hidden sm:block"><LanguageToggle /></div>

          {/* ปุ่มลัดสลับเข้าหน้าระบบหลังบ้าน — แสดงเฉพาะผู้มีสิทธิ์ระดับ admin ขึ้นไปเท่านั้น */}
          {showAdminLink && (
            <Link
              href={adminHref}
              className="hidden sm:inline-flex items-center gap-1.5 rounded-[10px] border border-burgundy/25 bg-burgundy-tint px-3 py-[7px] font-heading text-[13px] font-semibold text-burgundy hover:bg-burgundy hover:text-white transition-colors whitespace-nowrap"
            >
              {t("adminPanel")}
            </Link>
          )}

          {/* 3.2 User Pill (ยังไม่ล็อกอิน = ปุ่มเข้าสู่ระบบ / ล็อกอินแล้ว = ชื่อ + เมนูออกจากระบบ) */}
          {!user ? (
            <Link
              href="/login"
              className="flex items-center px-[16px] py-[8px] rounded-[10px] bg-burgundy text-white font-heading text-[14px] font-semibold whitespace-nowrap hover:bg-burgundy-hover transition-colors"
            >
              {t("login")}
            </Link>
          ) : (
          <div className="relative">
          <button
            type="button"
            onClick={() => {
              setIsUserMenuOpen((prev) => !prev);
              setIsMobileMenuOpen(false); // เปิดได้ทีละเมนู
              onUserClick?.();
            }}
            aria-expanded={isUserMenuOpen}
            aria-haspopup="menu"
            className="flex items-center p-[4px] sm:pl-[6px] sm:pr-[14px] sm:py-[6px] gap-[10px] rounded-full border border-line bg-transparent hover:bg-black/[0.02] transition-colors cursor-pointer"
          >
            {/* Avatar (Size: 32x32px) */}
            <div className="w-[32px] h-[32px] rounded-full bg-burgundy-tint text-burgundy text-[14px] leading-[23.1px] font-semibold flex items-center justify-center shrink-0 overflow-hidden">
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
                  {user.avatarText ?? (user.name ? user.name.charAt(0) : "U")}
                </span>
              )}
            </div>

            {/* User Name (ซ่อนบนมือถือเล็กมากๆ เพื่อกันล้นจอ แสดงในเมนูแทน) */}
            <span className="hidden sm:inline text-[15px] leading-[24.75px] font-medium text-ink whitespace-nowrap">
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

          {/* เมนูใต้ชื่อผู้ใช้ */}
          {isUserMenuOpen && (
            <>
              {/* คลิกที่อื่นเพื่อปิดเมนู */}
              <div className="fixed inset-0 z-40" onClick={() => setIsUserMenuOpen(false)} aria-hidden="true" />
              <div
                role="menu"
                className="absolute right-0 top-full mt-2 z-50 w-[220px] rounded-[12px] border border-line bg-white p-2 shadow-lg"
              >
                <div className="px-3 py-2 border-b border-line mb-1">
                  <p className="text-[14px] font-semibold text-ink truncate">{user.name}</p>
                  {user.email && <p className="text-[12px] text-ink-faint truncate">{user.email}</p>}
                </div>
                {showVerifyEmail && (
                  <Link
                    href="/verify-email"
                    role="menuitem"
                    onClick={() => setIsUserMenuOpen(false)}
                    className="block w-full text-left px-3 py-2 rounded-[8px] text-[14px] font-semibold text-[#8A4A12] bg-[#FFF4E0] hover:bg-[#FDE8C4] mb-1"
                  >
                    {t("verifyEmail")}
                  </Link>
                )}
                {showAdminLink && (
                  <Link
                    href={adminHref}
                    role="menuitem"
                    onClick={() => setIsUserMenuOpen(false)}
                    className="block w-full text-left px-3 py-2 rounded-[8px] text-[14px] font-semibold text-burgundy hover:bg-burgundy-tint"
                  >
                    {t("adminPanel")}
                  </Link>
                )}
                <Link
                  href="/account/password"
                  role="menuitem"
                  onClick={() => setIsUserMenuOpen(false)}
                  className="block w-full text-left px-3 py-2 rounded-[8px] text-[14px] font-medium text-ink hover:bg-page"
                >
                  {t("changePassword")}
                </Link>
                <form action={logout}>
                  <button
                    type="submit"
                    role="menuitem"
                    className="w-full text-left px-3 py-2 rounded-[8px] text-[14px] font-medium text-[#B42318] hover:bg-[#FCE8E6] cursor-pointer"
                  >
                    {t("logout")}
                  </button>
                </form>
              </div>
            </>
          )}
          </div>
          )}

          {/* 3.3 Mobile / Tablet Hamburger Toggle Button (< lg) */}
          <button
            type="button"
            onClick={() => {
              setIsMobileMenuOpen((prev) => !prev);
              setIsUserMenuOpen(false); // เปิดได้ทีละเมนู
            }}
            aria-expanded={isMobileMenuOpen}
            aria-label={isMobileMenuOpen ? t("closeMenu") : t("openMenu")}
            className="lg:hidden flex items-center justify-center w-[40px] h-[40px] rounded-[10px] border border-line bg-white text-ink hover:bg-page transition-colors cursor-pointer shrink-0"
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

      {/* แถบแจ้งเตือนเมื่อผู้ใช้ล็อกอินอยู่แต่ยังไม่ได้ยืนยันอีเมล OTP */}
      {showVerifyBanner && (
        <div
          role="status"
          className="border-t border-[#F3D9A8] bg-[#FFF4E0] text-[#8A4A12]"
        >
          <div className="mx-auto w-full max-w-[1280px] px-4 sm:px-6 md:px-10 py-2 flex flex-wrap items-center justify-between gap-2 text-[13px] sm:text-[14px]">
            <p className="font-medium leading-snug">{t("verifyBannerText")}</p>
            <Link
              href="/verify-email"
              className="inline-flex items-center rounded-[8px] bg-burgundy px-3 py-1.5 text-[13px] font-semibold text-white hover:bg-burgundy-hover transition-colors whitespace-nowrap shrink-0"
            >
              {t("verifyBannerAction")}
            </Link>
          </div>
        </div>
      )}

      {/* 4. Mobile & Tablet Dropdown Menu (< lg) */}
      {isMobileMenuOpen && (
        <div className="lg:hidden absolute top-full left-0 right-0 bg-white border-b border-line shadow-lg px-4 sm:px-6 md:px-10 py-4 flex flex-col gap-3">
          <nav className="flex flex-col gap-1" aria-label={t("mainMenu")}>
            {navItems.map((item, index) => {
              const isActive = isItemActive(item);
              return (
                <Link
                  key={item.id ?? item.href ?? index}
                  href={item.href}
                  onClick={() => setIsMobileMenuOpen(false)}
                  className={`px-4 py-3 rounded-[10px] text-[15px] leading-[24px] transition-colors ${
                    isActive
                      ? "bg-burgundy-tint text-burgundy font-semibold"
                      : "text-ink-soft font-medium hover:bg-page hover:text-burgundy"
                  }`}
                >
                  {item.label}
                </Link>
              );
            })}
            {showVerifyEmail && (
              <Link
                href="/verify-email"
                onClick={() => setIsMobileMenuOpen(false)}
                className="px-4 py-3 rounded-[10px] text-[15px] leading-[24px] font-semibold text-[#8A4A12] bg-[#FFF4E0] hover:bg-[#FDE8C4] transition-colors"
              >
                {t("verifyEmail")}
              </Link>
            )}
            {showAdminLink && (
              <Link
                href={adminHref}
                onClick={() => setIsMobileMenuOpen(false)}
                className="px-4 py-3 rounded-[10px] text-[15px] leading-[24px] font-semibold text-burgundy bg-burgundy-tint/60 hover:bg-burgundy-tint transition-colors"
              >
                {t("adminPanel")}
              </Link>
            )}
          </nav>

          {/* แถบเปลี่ยนภาษาและชื่อผู้ใช้สำหรับหน้าจอมือถือขนาดเล็ก (< sm) */}
          <div className="sm:hidden flex items-center justify-between pt-3 border-t border-line">
            <span className="text-[14px] font-medium text-ink">
              {user?.name}
            </span>
            <LanguageToggle />
          </div>
        </div>
      )}
    </header>
  );
}