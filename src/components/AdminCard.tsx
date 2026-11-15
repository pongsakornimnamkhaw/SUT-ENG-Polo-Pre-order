"use client";

import React from "react";
import Link from "next/link";

export interface AdminCardProps {
  /**
   * หัวข้อการ์ด (เช่น "คำสั่งซื้อทั้งหมด", "ยอดชำระแล้ว", "สลิปรอตรวจสอบ")
   * Figma: IBM Plex Sans Thai 500 (Medium), 14px, Line-height: 23px, Color: #625B5D
   * @default "คำสั่งซื้อทั้งหมด"
   */
  title?: React.ReactNode;

  /**
   * ค่าตัวเลขหรือสถิติหลัก
   * Figma: Kanit 600 (SemiBold), 30px, Line-height: 45px, Color: #1E1A1B
   * @default "248"
   */
  value?: React.ReactNode;

  /**
   * หน่วยนับ (เช่น "ตัว", "รายการ", "บาท")
   * Figma: IBM Plex Sans Thai 400 (Regular), 14px, Line-height: 23px, Color: #625B5D
   * @default "ตัว"
   */
  unit?: React.ReactNode;

  /**
   * ข้อความเพิ่มเติมด้านล่าง (เช่น "+18 วันนี้", "รอตรวจสอบ", "อัปเดตล่าสุด 10 นาทีที่แล้ว")
   * Figma: IBM Plex Sans Thai 500 (Medium), 13px, Line-height: 21px, Color: #625B5D
   * @default "+18 วันนี้"
   */
  subtext?: React.ReactNode;

  /**
   * สีของข้อความตัวเลขหลัก (ทางเลือก เช่น สีส้ม #F26522, สีเขียว #1B7A43)
   * @default "#1E1A1B"
   */
  valueColor?: string;

  /**
   * สีของข้อความเพิ่มเติมด้านล่าง (ทางเลือก เช่น สีเขียว, สีแดง, สีส้ม)
   * @default "#625B5D"
   */
  subtextColor?: string;

  /**
   * ไอคอนหรือ Badge เพิ่มเติมที่มุมขวาบน (ทางเลือก)
   */
  icon?: React.ReactNode;
  badge?: React.ReactNode;

  /**
   * URL ลิงก์เมื่อต้องการให้คลิกที่การ์ดแล้วนำทางไปหน้านั้นๆ
   */
  href?: string;

  /**
   * Callback เมื่อคลิกที่การ์ด
   */
  onClick?: (e: React.MouseEvent<HTMLDivElement | HTMLAnchorElement>) => void;

  /**
   * คลาส CSS เพิ่มเติมสำหรับ Container การ์ด
   */
  className?: string;
}

export default function AdminCard({
  title = "คำสั่งซื้อทั้งหมด",
  value = "248",
  unit = "ตัว",
  subtext = "",
  valueColor,
  subtextColor,
  icon,
  badge,
  href,
  onClick,
  className = "",
}: AdminCardProps) {
  const cardContent = (
    <div
      onClick={onClick}
      className={`box-border flex flex-col shadow-lg items-start px-[16px] sm:px-[24px] py-[16px] sm:py-[20px] gap-[4px] sm:gap-[6px] w-full max-w-[275.75px] min-h-[120px] sm:min-h-[143px] bg-[#FFFFFF] border border-[#E6DDDA] rounded-[16px] select-none transition-all duration-150 ${
        onClick || href ? "cursor-pointer hover:shadow-md hover:border-[#800020]/30" : ""
      } ${className}`}
    >
      {/* 1. Header Row (Title + Optional Icon/Badge) */}
      <div className="flex flex-row items-center justify-between w-full h-[23px] shrink-0">
        <span className="font-heading font-medium text-[15px] sm:text-[18px] leading-[23px] text-burgundy truncate">
          {title}
        </span>

        {/* Optional Icon / Badge */}
        {badge ? (
          <div className="shrink-0">{badge}</div>
        ) : icon ? (
          <div className="shrink-0 text-[#8E8688]">{icon}</div>
        ) : null}
      </div>

      {/* 2. Value & Unit Row (Height 45px, Items baseline, Gap 6px) */}
      <div className="flex flex-row items-baseline gap-[6px] h-[45px] shrink-0">
        {/* Value (Kanit 600, 30px, line-height 45px, color #1E1A1B) */}
        <span
          className="font-heading font-semibold text-[30px] leading-[45px] tracking-tight"
          style={{ color: valueColor || "#1E1A1B" }}
        >
          {value}
        </span>

        {/* Unit (IBM Plex Sans Thai 400, 14px, line-height 23px, color #625B5D) */}
        {unit && (
          <span className="font-sans font-normal text-[14px] leading-[23px] text-[#625B5D]">
            {unit}
          </span>
        )}
      </div>

      {/* 3. Subtext Row (IBM Plex Sans Thai 500, 13px, line-height 21px, color #625B5D) */}
      {subtext && (
        <div className="min-h-[21px] shrink-0">
          <span
            className="font-sans font-medium text-[13px] leading-[21px]"
            style={{ color: subtextColor || "#625B5D" }}
          >
            {subtext}
          </span>
        </div>
      )}
    </div>
  );

  if (href) {
    return (
      <Link href={href} className="block no-underline text-inherit max-w-[275.75px] w-full">
        {cardContent}
      </Link>
    );
  }

  return cardContent;
}

export { AdminCard };