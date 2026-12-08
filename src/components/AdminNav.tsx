"use client";

import React from "react";
import Image from "next/image";
import { Link, usePathname } from "@/i18n/navigation";
import type { UserPermissionRole } from "@/lib/permissions";

export interface AdminNavItem {
  id: string;
  label: string;
  href: string;
  icon?: React.ReactNode;
  badge?: string | number;
  badgeBgColor?: string;
  badgeTextColor?: string;
  isActive?: boolean;
  onClick?: (e: React.MouseEvent) => void;
}

export interface AdminUserProfile {
  name: string;
  email?: string;
  avatarInitial?: string;
  avatarBg?: string;
  avatarUrl?: string;
}

export interface AdminNavProps {
  /** Logo Image source path */
  logoSrc?: string;
  logoAlt?: string;
  logoHref?: string;
  customLogo?: React.ReactNode;

  /** Badge text below the logo */
  adminBadgeText?: React.ReactNode;
  /** สีของป้ายบทบาท: "default" = เลือดหมูอ่อน (Finance Admin), "pickup" = น้ำเงินอ่อน (Pickup Admin), "gold" = ทอง (Super Admin) */
  adminBadgeTone?: "default" | "pickup" | "gold";

  /** Navigation items list */
  navItems?: AdminNavItem[];

  /** Manually specified active navigation item id */
  activeId?: string;

  /** Callback when navigation item is clicked */
  onItemClick?: (item: AdminNavItem, e: React.MouseEvent) => void;

  /** User profile information at bottom */
  user?: AdminUserProfile;
  onUserClick?: () => void;

  /** Logout action configuration */
  logoutLabel?: React.ReactNode;
  logoutHref?: string;
  onLogout?: (e: React.MouseEvent) => void;

  /** Additional CSS class for sidebar container */
  className?: string;
}

/** 1. Grid Icon (ภาพรวม) */
function GridIcon({ className = "w-[20px] h-[20px]" }: { className?: string }) {
  return (
    <svg
      width="20"
      height="20"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
    >
      <rect x="3" y="3" width="7" height="7" rx="1.5" />
      <rect x="14" y="3" width="7" height="7" rx="1.5" />
      <rect x="14" y="14" width="7" height="7" rx="1.5" />
      <rect x="3" y="14" width="7" height="7" rx="1.5" />
    </svg>
  );
}

/** 2. Box Icon (การรับเสื้อ) */
function BoxIcon({ className = "w-[20px] h-[20px]" }: { className?: string }) {
  return (
    <svg
      width="20"
      height="20"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
    >
      <path d="M21 8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16Z" />
      <path d="m3.3 7 8.7 5 8.7-5" />
      <path d="M12 22V12" />
    </svg>
  );
}

/** 3. Logout Icon (ออกจากระบบ) */
function LogoutIcon({ className = "w-[18px] h-[18px]" }: { className?: string }) {
  return (
    <svg
      width="18"
      height="18"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
    >
      <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
      <polyline points="16 17 21 12 16 7" />
      <line x1="21" y1="12" x2="9" y2="12" />
    </svg>
  );
}

/** 4. Shield Icon (Super Admin) */
function ShieldIcon({ className = "w-[20px] h-[20px]" }: { className?: string }) {
  return (
    <svg
      width="20"
      height="20"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
    >
      <path d="M12 3 4.5 6v5.5c0 4.6 3.2 8.3 7.5 9.5 4.3-1.2 7.5-4.9 7.5-9.5V6L12 3Z" />
      <path d="m9 12 2 2 4-4" />
    </svg>
  );
}

/** เมนู Super Admin — แสดงเฉพาะแอดมินที่มีสิทธิ์ super admin (ใช้กับ withSuperAdminItem) */
export const SUPER_ADMIN_NAV_ITEM: AdminNavItem = {
  id: "super",
  label: "Super Admin",
  href: "/admin/super",
  icon: <ShieldIcon />,
};

/** เพิ่มเมนู Super Admin ต่อท้าย ถ้าผู้ใช้เป็น super admin */
export function withSuperAdminItem(items: AdminNavItem[], isSuperAdmin: boolean): AdminNavItem[] {
  return isSuperAdmin ? [...items, SUPER_ADMIN_NAV_ITEM] : items;
}

/** คืนรายการเมนู Sidebar เฉพาะหน้าที่สิทธิ์นั้นเข้าถึงได้ */
export function getAdminNavItemsForRole(
  permissionRole: UserPermissionRole,
  counts: { pending?: number; ready?: number } = {},
): AdminNavItem[] {
  const overviewItem: AdminNavItem = {
    ...DEFAULT_ADMIN_NAV_ITEMS[0],
    badge: counts.pending,
    isActive: undefined,
  };
  const pickupItem: AdminNavItem = {
    ...DEFAULT_ADMIN_NAV_ITEMS[1],
    badge: counts.ready,
    badgeBgColor: "#F26522",
    badgeTextColor: "#FFFFFF",
    isActive: undefined,
  };

  if (permissionRole === "super_admin") {
    return [overviewItem, pickupItem, SUPER_ADMIN_NAV_ITEM];
  }
  if (permissionRole === "pickup_admin") {
    return [pickupItem];
  }
  return [overviewItem];
}

// รายการเมนูเริ่มต้น (เหลือเฉพาะ ภาพรวม พร้อม Badge จำนวนสลิป และการรับเสื้อ)
export const DEFAULT_ADMIN_NAV_ITEMS: AdminNavItem[] = [
  {
    id: "overview",
    label: "ภาพรวม",
    href: "/admin",
    icon: <GridIcon />,
    badge: 12,
    badgeBgColor: "#F26522",
    badgeTextColor: "#FFFFFF",
    isActive: true,
  },
  {
    id: "pickup",
    label: "รับเสื้อ / จัดส่ง",
    href: "/admin/pickup",
    icon: <BoxIcon />,
  },
];

/**
 * AdminNav Component
 * ออกแบบตามโครงสร้าง CSS และ Design Token จาก Figma อย่างแม่นยำ:
 * - Sidebar: Box-sizing border-box, Width 225px, Height 100% / min-h-screen, Padding 28px 20px, Gap 8px, BG #FFFFFF, Border-right 1px #E6DDDA
 * - Header: Padding 0 0 20px 8px, Gap 8px, Width 184px, Height 94px
 *   - Logo: 176px x 40px
 *   - Badge: Padding 3px 8px, Width 131px, Height 26px, BG #F7E9EC, Radius 6px, Text IBM Plex Sans Thai 600, 12px, #800020
 * - Nav Item (45px): Padding 10px 12px, Gap 12px, Radius 10px
 *   - Active: BG #F7E9EC, Text #800020, Font 600
 *   - Inactive: Text #625B5D, Font 500
 *   - Badge: Padding 2px 8px, Height 24px, BG #F26522, Radius 999px, Text #FFFFFF 12px 600
 * - Spacer: Flex-grow 1
 * - User Profile: Padding 12px 0 0 12px, Gap 10px, Height 55px, Avatar 36x36px (#800020), Name #1E1A1B (14px 600), Email #8E8688 (12px 400)
 * - Logout: Padding 8px 0 0 12px, Gap 10px, Height 31px, Icon 18x18px, Text #625B5D (14px 500)
 */
export default function AdminNav({
  logoSrc = "/ENGi Lettermark-TH-Burgundy.png",
  logoAlt = "สำนักวิชาวิศวกรรมศาสตร์ มทส.",
  logoHref = "/admin",
  customLogo,
  adminBadgeText = "ระบบหลังบ้าน · Admin",
  adminBadgeTone = "default",
  navItems = DEFAULT_ADMIN_NAV_ITEMS,
  activeId,
  onItemClick,
  user = {
    name: "เจ้าหน้าที่ฝ่ายกิจการ",
    email: "staff@sut.ac.th",
    avatarInitial: "จ",
    avatarBg: "#800020",
  },
  onUserClick,
  logoutLabel = "ออกจากระบบ",
  logoutHref = "/auth/logout",
  onLogout,
  className = "",
}: AdminNavProps) {
  const pathname = usePathname();

  return (
    <aside
      className={`box-border flex flex-col items-start px-[20px] py-[28px] gap-[8px] w-[225px] h-full min-h-dvh bg-white border-r border-line select-none shrink-0 ${className}`}
    >
      {/* 1. Header Frame (Logo + Admin Badge) */}
      <div className="flex flex-col items-start pt-0 pr-0 pb-[20px] pl-[8px] gap-[20px] w-full border-b border-line mb-[8px] shrink-0">
        {/* Logo */}
        {customLogo ? (
          customLogo
        ) : (
          <Link
            href={logoHref}
            className="relative w-[176px] h-[40px] block focus:outline-none"
          >
            <Image
              src={logoSrc}
              alt={logoAlt}
              fill
              sizes="176px"
              priority
              className="object-contain object-left"
            />
          </Link>
        )}

        {/* Admin Badge Frame (Padding 3px 8px, BG #F7E9EC, Radius 6px) */}
        {/* ป้ายบทบาท: Finance Admin = เลือดหมูอ่อน / Pickup Admin = น้ำเงินอ่อน / Super Admin = ทอง */}
        <div
          className={`flex flex-row items-center px-[8px] py-[3px] w-fit h-[26px] rounded-[6px] shrink-0 ${
            adminBadgeTone === "gold"
              ? "bg-gold-soft ring-1 ring-gold/60"
              : adminBadgeTone === "pickup"
                ? "bg-[#EAF1FB] ring-1 ring-[#CBDCF3]"
                : "bg-burgundy-tint"
          }`}
        >
          <span
            className={`font-sans font-semibold text-[12px] leading-[20px] whitespace-nowrap ${
              adminBadgeTone === "gold"
                ? "text-gold-deep"
                : adminBadgeTone === "pickup"
                  ? "text-[#1F4E99]"
                  : "text-burgundy"
            }`}
          >
            {adminBadgeText}
          </span>
        </div>
      </div>

      {/* 2. Navigation Menu Items List */}
      <nav className="flex flex-col gap-[8px] w-full" aria-label="เมนูระบบหลังบ้าน">
        {navItems.map((item) => {
          // คำนวณสถานะ Active: จาก prop activeId หรือ pathname หรือ item.isActive
          const isItemActive =
            activeId !== undefined
              ? activeId === item.id
              : item.isActive !== undefined
                ? item.isActive
                : pathname ? pathname === item.href || pathname.startsWith(`${item.href}/`) : false;

          return (
            <Link
              key={item.id}
              href={item.href}
              onClick={(e) => {
                item.onClick?.(e);
                onItemClick?.(item, e);
              }}
              className={`box-border flex flex-row items-center px-[12px] py-[10px] gap-[12px] w-[184px] h-[45px] rounded-[10px] transition-colors no-underline ${isItemActive
                ? "bg-burgundy-tint text-burgundy"
                : "bg-transparent text-ink-soft hover:bg-burgundy-tint/50 hover:text-burgundy"
                }`}
            >
              {/* Menu Icon (20x20px) */}
              <span className="w-[20px] h-[20px] shrink-0 flex items-center justify-center text-current">
                {item.icon}
              </span>

              {/* Menu Label */}
              <span
                className={`font-sans text-[15px] leading-[25px] flex-1 truncate ${isItemActive ? "font-semibold text-burgundy" : "font-medium text-ink-soft"
                  }`}
              >
                {item.label}
              </span>

              {/* Optional Badge (เช่น ตัวเลขออร์เดอร์รอตรวจ: 12) */}
              {item.badge !== undefined && item.badge !== null && (
                <div
                  className="box-border flex flex-row justify-center items-center px-[8px] py-[2px] min-w-[31px] h-[24px] rounded-full shrink-0"
                  style={{
                    backgroundColor: item.badgeBgColor || "#F26522",
                  }}
                >
                  <span
                    className="font-sans font-semibold text-[12px] leading-[20px]"
                    style={{
                      color: item.badgeTextColor || "#FFFFFF",
                    }}
                  >
                    {item.badge}
                  </span>
                </div>
              )}
            </Link>
          );
        })}
      </nav>

      {/* 3. Spacer Frame (Figma: flex-grow 1 เพื่อดันโปรไฟล์และปุ่ม Logout ลงด้านล่าง) */}
      <div className="flex-1 w-full min-h-[40px]" />

      {/* 4. User Profile Section (Padding 12px 0 0 12px, Gap 10px, Height 55px) */}
      <div
        onClick={onUserClick}
        className={`flex flex-row items-center pt-[12px] pr-0 pb-0 pl-[12px] gap-[10px] w-[176px] h-[55px] shrink-0 ${onUserClick ? "cursor-pointer hover:opacity-85 transition-opacity" : ""
          }`}
      >
        {/* User Avatar Circle (36x36px, BG #800020, Radius 999px) */}
        <div
          className="flex flex-row justify-center items-center w-[36px] h-[36px] rounded-full shrink-0 text-white overflow-hidden"
          style={{ backgroundColor: user.avatarBg || "#800020" }}
        >
          {user.avatarUrl ? (
            <Image
              src={user.avatarUrl}
              alt={user.name}
              width={36}
              height={36}
              className="w-full h-full object-cover"
            />
          ) : (
            <span className="font-sans font-semibold text-[14px] leading-[23px] text-white">
              {user.avatarInitial || user.name.charAt(0) || "จ"}
            </span>
          )}
        </div>

        {/* User Info (Name + Email) */}
        <div className="flex flex-col items-start w-[118px] min-w-0">
          <span className="font-sans font-semibold text-[14px] leading-[23px] text-ink truncate w-full">
            {user.name}
          </span>
          {user.email && (
            <span className="font-sans font-normal text-[12px] leading-[20px] text-ink-faint truncate w-full">
              {user.email}
            </span>
          )}
        </div>
      </div>

      {/* สลับไปฝั่งนักศึกษา (สั่งจองเสื้อ / คำสั่งซื้อของฉัน) */}
      <Link
        href="/"
        className="flex flex-row items-center pt-[8px] pl-[12px] gap-[10px] h-[31px] shrink-0 text-ink-soft hover:text-burgundy transition-colors no-underline"
      >
        <span className="w-[18px] h-[18px] shrink-0 flex items-center justify-center text-current">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d="M3 10.5 12 3l9 7.5" />
            <path d="M5 9.5V20h14V9.5" />
            <path d="M9.5 20v-6h5v6" />
          </svg>
        </span>
        <span className="font-sans font-medium text-[14px] leading-[23px] text-current">หน้าสั่งจอง (นักศึกษา)</span>
      </Link>

      {/* เปลี่ยนรหัสผ่าน (เส้นทางเดียวกับหน้าของนักศึกษา) */}
      <Link
        href="/account/password"
        className="flex flex-row items-center pt-[8px] pl-[12px] gap-[10px] h-[31px] shrink-0 text-ink-soft hover:text-burgundy transition-colors no-underline"
      >
        <span className="w-[18px] h-[18px] shrink-0 flex items-center justify-center text-current">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <rect x="4" y="11" width="16" height="10" rx="2" />
            <path d="M8 11V7a4 4 0 0 1 8 0v4" />
          </svg>
        </span>
        <span className="font-sans font-medium text-[14px] leading-[23px] text-current">เปลี่ยนรหัสผ่าน</span>
      </Link>

      {/* 5. Logout Button (Padding 8px 0 0 12px, Gap 10px, Height 31px) */}
      {logoutHref ? (
        <Link
          href={logoutHref}
          onClick={onLogout}
          className="flex flex-row items-center pt-[8px] pr-0 pb-0 pl-[12px] gap-[10px] w-[120px] h-[31px] shrink-0 text-ink-soft hover:text-burgundy transition-colors no-underline cursor-pointer"
        >
          <span className="w-[18px] h-[18px] shrink-0 flex items-center justify-center text-current">
            <LogoutIcon />
          </span>
          <span className="font-sans font-medium text-[14px] leading-[23px] text-current">
            {logoutLabel}
          </span>
        </Link>
      ) : (
        <button
          type="button"
          onClick={onLogout}
          className="flex flex-row items-center pt-[8px] pr-0 pb-0 pl-[12px] gap-[10px] w-[120px] h-[31px] shrink-0 text-ink-soft hover:text-burgundy transition-colors cursor-pointer bg-transparent border-0 p-0"
        >
          <span className="w-[18px] h-[18px] shrink-0 flex items-center justify-center text-current">
            <LogoutIcon />
          </span>
          <span className="font-sans font-medium text-[14px] leading-[23px] text-current">
            {logoutLabel}
          </span>
        </button>
      )}
    </aside>
  );
}

export { AdminNav };

