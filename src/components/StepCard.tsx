"use client";

import React from "react";

export interface StepCardProps {
  /**
   * หมายเลขขั้นตอน (ทางเลือก เช่น 1, 2, 3)
   * แสดงเป็นตัวเลขใหญ่ "01", "02" ด้านบนของขั้นตอน
   */
  stepNumber?: number | string;

  /** หัวข้อขั้นตอน (เช่น "เลือกไซซ์") */
  title?: React.ReactNode;

  /** ข้อความอธิบายขั้นตอน */
  description?: React.ReactNode;

  /**
   * ไอคอนกำหนดเอง
   * หากไม่ระบุจะใช้ไอคอนเสื้อโปโล
   */
  icon?: React.ReactNode;

  /** ขั้นตอนสุดท้าย: ไม่ต้องวาดเส้นต่อไปยังขั้นถัดไป */
  isLast?: boolean;

  /** คลาส CSS เพิ่มเติม */
  className?: string;

  /** Callback เมื่อคลิก */
  onClick?: () => void;
}

/**
 * ขั้นตอนหนึ่งจุดบน "เส้นทาง" การสั่งจอง (ใช้ภายใน <ol>)
 * ตัวเลขใหญ่ + เส้นต่อไปยังขั้นถัดไป เหมือนป้ายบอกทางในอาคาร
 */
export default function StepCard({
  stepNumber,
  title = "เลือกไซซ์",
  description = "เลือกขนาดและจำนวนเสื้อที่ต้องการ",
  icon,
  isLast = false,
  className = "",
  onClick,
}: StepCardProps) {
  const number =
    typeof stepNumber === "number" ? String(stepNumber).padStart(2, "0") : stepNumber;

  return (
    <li
      onClick={onClick}
      className={`group relative flex flex-col items-start gap-4 ${onClick ? "cursor-pointer" : ""} ${className}`}
    >
      {/* แถวบน: ตัวเลข + ไอคอน + เส้นต่อ */}
      <div className="flex w-full items-center gap-3">
        {number !== undefined && (
          <span className="font-heading font-bold text-[44px] leading-none text-burgundy">
            {number}
          </span>
        )}
        <span className="flex size-10 shrink-0 items-center justify-center rounded-full border border-line bg-white text-burgundy transition-colors duration-300 group-hover:bg-burgundy group-hover:border-burgundy group-hover:text-white">
          {icon ?? (
            <svg
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.8"
              strokeLinecap="round"
              strokeLinejoin="round"
              className="w-[22px] h-[22px]"
              aria-hidden="true"
            >
              <path d="M20.38 3.46 16 2a4 4 0 0 1-8 0L3.62 3.46a2 2 0 0 0-1.34 2.23l.58 3.47a1 1 0 0 0 .99.84H6v10c0 1.1.9 2 2 2h8a2 2 0 0 0 2-2V10h2.15a1 1 0 0 0 .99-.84l.58-3.47a2 2 0 0 0-1.34-2.23z" />
            </svg>
          )}
        </span>
        {/* เส้นต่อไปยังขั้นถัดไป (แสดงเฉพาะจอใหญ่ที่เรียง 4 ขั้นในแถวเดียว) */}
        {!isLast && (
          <span className="hidden xl:block h-px flex-1 bg-line" aria-hidden="true">
            <span className="block h-px w-0 bg-gold transition-all duration-500 group-hover:w-full" />
          </span>
        )}
      </div>

      <div className="flex flex-col gap-2 w-full">
        <h3 className="font-heading font-semibold text-[19px] sm:text-[20px] leading-[1.4] text-ink">
          {title}
        </h3>
        <p className="font-sans text-[15px] leading-[1.65] text-ink-soft max-w-[32ch]">
          {description}
        </p>
      </div>
    </li>
  );
}
