"use client";

import React from "react";

export type StatusType =
  | "Pending"
  | "Paid"
  | "Ready"
  | "Rejected"
  | "pending"
  | "paid"
  | "ready"
  | "rejected"
  | "รอตรวจสอบ"
  | "ชำระแล้ว"
  | "พร้อมรับ"
  | "ต้องแก้ไข";

export interface StatusProps {
  /**
   * สถานะของคำสั่งซื้อ:
   * - "Pending" | "pending": รอตรวจสอบ (พื้นหลัง #FFF2D9, จุดและข้อความ #9A5B00)
   * - "Paid" | "paid": ชำระแล้ว (พื้นหลัง #E6EEFA, จุดและข้อความ #1F4F99)
   * - "Ready" | "ready": พร้อมรับ (พื้นหลัง #E4F3EA, จุดและข้อความ #1B7A43)
   * - "Rejected" | "rejected": ต้องแก้ไข (พื้นหลัง #FCE8E6, จุดและข้อความ #B42318)
   * @default "Pending"
   */
  status?: StatusType;

  /**
   * ข้อความป้ายสถานะ (ทางเลือก หากไม่ระบุจะใช้ข้อความเริ่มต้นตามสถานะ)
   */
  label?: React.ReactNode;

  /**
   * แสดงจุดสถานะหรือไม่
   * @default true
   */
  showDot?: boolean;

  /**
   * จุดหรือไอคอนกำหนดเอง (หากต้องการใส่ไอคอนแทนจุดกลม 8x8px)
   */
  customDot?: React.ReactNode;

  /**
   * คลาส CSS เพิ่มเติมสำหรับ Badge Container
   */
  className?: string;
}

interface StatusStyleConfig {
  defaultLabel: string;
  bgClass: string;
  colorClass: string;
  dotColorClass: string;
}

const STATUS_CONFIGS: Record<string, StatusStyleConfig> = {
  pending: {
    defaultLabel: "รอตรวจสอบ",
    bgClass: "bg-[#FFF2D9]",
    colorClass: "text-[#9A5B00]",
    dotColorClass: "bg-[#9A5B00]",
  },
  paid: {
    defaultLabel: "ชำระแล้ว",
    bgClass: "bg-[#E6EEFA]",
    colorClass: "text-[#1F4F99]",
    dotColorClass: "bg-[#1F4F99]",
  },
  ready: {
    defaultLabel: "พร้อมรับ",
    bgClass: "bg-[#E4F3EA]",
    colorClass: "text-[#1B7A43]",
    dotColorClass: "bg-[#1B7A43]",
  },
  rejected: {
    defaultLabel: "ต้องแก้ไข",
    bgClass: "bg-[#FCE8E6]",
    colorClass: "text-[#B42318]",
    dotColorClass: "bg-[#B42318]",
  },
};

// แมปสถานะภาษาไทยหรือคำสะกดอื่นๆ เข้ากับคีย์มาตรฐาน
const normalizeStatusKey = (status: StatusType): string => {
  const normalized = String(status).toLowerCase().trim();
  if (normalized === "รอตรวจสอบ") return "pending";
  if (normalized === "ชำระแล้ว") return "paid";
  if (normalized === "พร้อมรับ") return "ready";
  if (normalized === "ต้องแก้ไข") return "rejected";
  return normalized;
};

/**
 * Status Badge Component
 * Based on Figma CSS design specs:
 * - Badge Container: Padding 5px 12px, Gap 6px, Height 31px, Radius 999px (rounded-full)
 * - Dot: Width 8px, Height 8px, Radius 999px (rounded-full)
 * - Typography: IBM Plex Sans Thai 600 (SemiBold), Size 13px, Line-height 21px
 * - Color codes:
 *   - Pending:  BG: #FFF2D9, Text/Dot: #9A5B00
 *   - Paid:     BG: #E6EEFA, Text/Dot: #1F4F99
 *   - Ready:    BG: #E4F3EA, Text/Dot: #1B7A43
 *   - Rejected: BG: #FCE8E6, Text/Dot: #B42318
 */
export default function Status({
  status = "Pending",
  label,
  showDot = true,
  customDot,
  className = "",
}: StatusProps) {
  const key = normalizeStatusKey(status);
  const config = STATUS_CONFIGS[key] || STATUS_CONFIGS.pending;
  const displayLabel = label ?? config.defaultLabel;

  return (
    <div
      className={`box-border inline-flex flex-row items-center px-[12px] py-[5px] gap-[6px] h-[31px] rounded-full select-none shrink-0 ${config.bgClass} ${className}`}
    >
      {/* Dot (Width: 8px, Height: 8px) */}
      {showDot &&
        (customDot ? (
          customDot
        ) : (
          <span
            className={`w-[8px] h-[8px] rounded-full shrink-0 ${config.dotColorClass}`}
            aria-hidden="true"
          />
        ))}

      {/* Label (IBM Plex Sans Thai 600, 13px, Line-height: 21px) */}
      <span
        className={`font-sans font-semibold text-[13px] leading-[21px] whitespace-nowrap ${config.colorClass}`}
      >
        {displayLabel}
      </span>
    </div>
  );
}

export { Status };

