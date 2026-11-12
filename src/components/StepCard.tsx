"use client";

import React from "react";

export interface StepCardProps {
  /**
   * หมายเลขขั้นตอน (ทางเลือก เช่น 1, 2, 3 หรือ "01")
   * หากระบุ จะนำมาประกอบหน้า title อัตโนมัติ เช่น "1. {title}"
   */
  stepNumber?: number | string;

  /**
   * หัวข้อขั้นตอน (เช่น "เลือกไซซ์" หรือ "1. เลือกไซซ์")
   * @default "1. เลือกไซซ์"
   */
  title?: React.ReactNode;

  /**
   * ข้อความอธิบายขั้นตอน
   * @default "เลือกขนาดและจำนวนเสื้อที่ต้องการ"
   */
  description?: React.ReactNode;

  /**
   * ไอคอนกำหนดเองขนาด 24x24px
   * หากไม่ระบุจะใช้ Default Polo Shirt Icon (stroke: #800020, 1.8px)
   */
  icon?: React.ReactNode;

  /** คลาส CSS เพิ่มเติมสำหรับ Container การ์ด */
  className?: string;

  /** Callback เมื่อคลิกการ์ด */
  onClick?: () => void;
}

export default function StepCard({
  stepNumber,
  title = "1. เลือกไซซ์",
  description = "เลือกขนาดและจำนวนเสื้อที่ต้องการ",
  icon,
  className = "",
  onClick,
}: StepCardProps) {
  // หากมีการส่ง stepNumber เข้ามา และ title เป็น string ที่ยังไม่มีตัวเลขนำหน้า
  const displayTitle =
    stepNumber !== undefined && typeof title === "string" && !title.startsWith(`${stepNumber}.`)
      ? `${stepNumber}. ${title}`
      : title;

  return (
    <div
      onClick={onClick}
      className={`box-border flex flex-col items-start p-6 sm:p-[28px] gap-[12px] w-full h-full min-h-[180px] sm:min-h-[206px] bg-white border border-[#E6DDDA] rounded-[16px] transition-all duration-200 ${
        onClick ? "cursor-pointer hover:shadow-md hover:border-[#800020]/30" : ""
      } ${className}`}
    >
      {/* 1. Icon Container Box (48x48px, Radius: 12px, BG: #F7E9EC) */}
      <div className="flex items-center justify-center w-[48px] h-[48px] bg-[#F7E9EC] rounded-[12px] shrink-0">
        {icon ? (
          icon
        ) : (
          /* Default Polo Shirt Icon (24x24px, Stroke: #800020, StrokeWidth: 1.8) */
          <svg
            width="24"
            height="24"
            viewBox="0 0 24 24"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
            className="w-[24px] h-[24px] text-[#800020]"
            aria-hidden="true"
          >
            <path
              d="M20.38 3.46 16 2a4 4 0 0 1-8 0L3.62 3.46a2 2 0 0 0-1.34 2.23l.58 3.47a1 1 0 0 0 .99.84H6v10c0 1.1.9 2 2 2h8a2 2 0 0 0 2-2V10h2.15a1 1 0 0 0 .99-.84l.58-3.47a2 2 0 0 0-1.34-2.23z"
              stroke="currentColor"
              strokeWidth="1.8"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            <path
              d="M12 2v6"
              stroke="currentColor"
              strokeWidth="1.8"
              strokeLinecap="round"
            />
          </svg>
        )}
      </div>

      {/* 2. Step Title (Kanit 600 SemiBold, 20px, Line-height: 30px, Color: #1E1A1B) */}
      <h3 className="font-heading font-semibold text-[18px] sm:text-[20px] leading-[28px] sm:leading-[30px] text-[#1E1A1B]">
        {displayTitle}
      </h3>

      {/* 3. Step Description (IBM Plex Sans Thai 400 Regular, 15px, Line-height: 150%, Color: #625B5D) */}
      <p className="font-sans font-normal text-[15px] leading-[150%] text-[#625B5D] w-full">
        {description}
      </p>
    </div>
  );
}

