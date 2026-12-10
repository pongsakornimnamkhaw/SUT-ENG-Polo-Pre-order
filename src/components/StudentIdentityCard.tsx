"use client";

import React from "react";

export interface StudentIdentityCardProps {
  studentName: string;
  studentId?: string;
  studentEmail?: string;
  /** true = บุคคลภายนอก (ไม่มีรหัสนักศึกษา) */
  isExternal?: boolean;
  className?: string;
}

/** การ์ดแสดงข้อมูลผู้สั่ง (Avatar + ชื่อ + รหัสนักศึกษา/บุคคลภายนอก + อีเมล) ใช้ร่วมกันทั้งหน้าตรวจสลิปและหน้าส่งมอบเสื้อ */
export default function StudentIdentityCard({
  studentName,
  studentId,
  studentEmail,
  isExternal,
  className = "",
}: StudentIdentityCardProps) {
  const avatarInitial = studentName.trim().charAt(0) || "น";
  const showExternalBadge = Boolean(isExternal || studentId === "บุคคลภายนอก");

  return (
    <div
      className={`box-border flex flex-row items-center p-[14px] gap-[12px] w-full bg-page border border-line rounded-[12px] ${className}`}
    >
      <div className="flex items-center justify-center w-[44px] h-[44px] rounded-full bg-burgundy text-white font-heading font-semibold text-[18px] shrink-0">
        {avatarInitial}
      </div>
      <div className="flex flex-col items-start min-w-0 flex-1 gap-[2px]">
        <span className="font-sans font-semibold text-[14px] leading-[20px] text-ink truncate w-full">
          {studentName}
        </span>
        {showExternalBadge ? (
          <span className="inline-flex items-center rounded-full border border-line-strong bg-white px-2 py-[1px] font-sans font-semibold text-[11px] leading-[16px] text-ink-soft">
            บุคคลภายนอก
          </span>
        ) : (
          studentId && (
            <span className="font-sans font-semibold text-[12px] leading-[18px] text-burgundy truncate w-full">
              รหัสนักศึกษา: {studentId}
            </span>
          )
        )}
        {studentEmail && (
          <span className="font-sans font-normal text-[12px] leading-[17px] text-muted truncate w-full">
            {studentEmail}
          </span>
        )}
      </div>
    </div>
  );
}
