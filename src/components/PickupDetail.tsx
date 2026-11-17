"use client";

import React from "react";
import type { PickupOrderRecord } from "@/components/PickupOrderTable";

export interface PickupDetailProps {
  order: PickupOrderRecord;
  formattedAmount: string;
  isSubmitting?: boolean;
  onMarkPickedUp?: () => void;
  onCancelPickup?: () => void;
  onViewSlip?: () => void;
  onClose?: () => void;
  className?: string;
}

function parseSizeAndQuantity(order: PickupOrderRecord): { size: string; quantity: number } {
  if (order.size && typeof order.quantity === "number") {
    return { size: order.size, quantity: order.quantity };
  }
  const match = order.sizeText
    .trim()
    .match(/^(S|M|L|XL|2XL|3XL)\s*[×xX*]\s*(\d+)$/i);
  if (match) {
    return { size: match[1].toUpperCase(), quantity: parseInt(match[2], 10) || 1 };
  }
  return { size: order.sizeText, quantity: 1 };
}

/**
 * PickupDetail Component (Right Inspector Panel — ส่งมอบเสื้อ)
 * อ้างอิงโครงสร้างและสีตามดีไซน์ FigCraft:
 * - Header: "ส่งมอบเสื้อ {orderNumber}" + ปุ่มกากบาทปิด
 * - Student Identity Card (#FAF7F5, Avatar 44x44px #800020)
 * - Visual Shirt Size Pick Box (#FBF4F6, Border 1.5px #800020, ตัวอักษรขนาดใหญ่ "ไซซ์ XL × 1 ตัว")
 * - Verification Summary Rows (เลขที่คำสั่งซื้อ, สถานะชำระเงิน, อนุมัติสลิปเมื่อ, สถานะปัจจุบัน)
 * - Eligibility Verification Banner (#E4F3EA / #FFF2D9)
 * - Instant Status Action Stack (ปุ่มเปลี่ยนสถานะเป็นรับเสื้อแล้ว / ปุ่มยกเลิกการรับเสื้อ + ปุ่มดูหลักฐานการชำระเงิน)
 */
export default function PickupDetail({
  order,
  formattedAmount,
  isSubmitting = false,
  onMarkPickedUp,
  onCancelPickup,
  onViewSlip,
  onClose,
  className = "",
}: PickupDetailProps) {
  const { size, quantity } = parseSizeAndQuantity(order);
  const isPickedUp = order.status === "verified" && Boolean(order.pickedUpAtIso);
  const isReady = order.status === "verified" && !order.pickedUpAtIso;
  const avatarInitial = order.studentName.trim().charAt(0) || "น";

  return (
    <aside
      className={`box-border flex flex-col items-start p-[20px] gap-[14px] w-full bg-[#FFFFFF] border border-[#E6DDDA] rounded-[16px] shadow-sm shrink-0 ${className}`}
    >
      {/* 1. Inspector Header */}
      <div className="flex flex-row justify-between items-center w-full">
        <h2 className="font-heading font-semibold text-[16px] leading-[24px] text-[#1F1A1C] m-0 truncate">
          ส่งมอบเสื้อ {order.orderNumber}
        </h2>
        <button
          type="button"
          onClick={onClose}
          title="ปิดหน้าต่าง"
          aria-label="ปิดหน้าต่าง"
          className="flex items-center justify-center w-[24px] h-[24px] text-[#6D6E70] hover:text-[#1F1A1C] transition-colors cursor-pointer bg-transparent border-0 p-0 shrink-0"
        >
          ✕
        </button>
      </div>

      {/* 2. Student Identity Card */}
      <div className="box-border flex flex-row items-center p-[14px] gap-[12px] w-full bg-[#FAF7F5] border border-[#EAE4DF] rounded-[12px]">
        <div className="flex items-center justify-center w-[44px] h-[44px] rounded-full bg-[#800020] text-[#FFFFFF] font-heading font-semibold text-[18px] shrink-0">
          {avatarInitial}
        </div>
        <div className="flex flex-col items-start min-w-0 flex-1 gap-[2px]">
          <span className="font-sans font-semibold text-[14px] leading-[20px] text-[#1F1A1C] truncate w-full">
            {order.studentName}
          </span>
          <span className="font-sans font-semibold text-[12px] leading-[18px] text-[#800020] truncate w-full">
            รหัสนักศึกษา: {order.studentId}
          </span>
          {order.studentEmail && (
            <span className="font-sans font-normal text-[12px] leading-[17px] text-[#6D6E70] truncate w-full">
              {order.studentEmail}
            </span>
          )}
        </div>
      </div>

      {/* 3. Visual Shirt Size Pick Box */}
      <div className="box-border flex flex-col items-center justify-center px-[20px] py-[14px] gap-[6px] w-full bg-[#FBF4F6] border-[1.5px] border-[#800020] rounded-[12px] text-center">
        <div className="inline-flex items-center px-[12px] py-[4px] rounded-full bg-[#FFFFFF] border border-[#E6DDDA]">
          <span className="font-sans font-medium text-[11px] leading-[16px] text-[#6D6E70]">
            รายการเสื้อที่ต้องหยิบส่งมอบ
          </span>
        </div>
        <div className="font-heading font-semibold text-[24px] leading-[30px] text-[#800020]">
          ไซซ์ {size} × {quantity} ตัว
        </div>
        <div className="font-sans font-normal text-[12px] leading-[18px] text-[#6D6E70]">
          เสื้อโปโลสำนักวิชาวิศวกรรมศาสตร์ (สีเลือดหมู)
        </div>
      </div>

      {/* 4. Verification Summary Rows */}
      <div className="flex flex-col gap-[8px] w-full pt-[2px]">
        <div className="flex flex-row justify-between items-center gap-2 w-full">
          <span className="font-sans font-normal text-[12px] leading-[18px] text-[#6D6E70]">
            เลขที่คำสั่งซื้อ
          </span>
          <span className="font-sans font-medium text-[12px] leading-[18px] text-[#1F1A1C]">
            {order.orderNumber}
          </span>
        </div>

        <div className="flex flex-row justify-between items-center gap-2 w-full">
          <span className="font-sans font-normal text-[12px] leading-[18px] text-[#6D6E70]">
            สถานะชำระเงิน
          </span>
          <span className="font-sans font-semibold text-[12px] leading-[18px] text-[#1F1A1C]">
            {order.status === "verified"
              ? `ชำระแล้ว (${formattedAmount})`
              : order.status === "pending"
                ? `รอตรวจสลิป (${formattedAmount})`
                : `สลิปไม่ถูกต้อง (${formattedAmount})`}
          </span>
        </div>

        <div className="flex flex-row justify-between items-center gap-2 w-full">
          <span className="font-sans font-normal text-[12px] leading-[18px] text-[#6D6E70]">
            {isPickedUp ? "รับเสื้อเมื่อ" : "อนุมัติสลิปเมื่อ"}
          </span>
          <span className="font-sans font-medium text-[12px] leading-[18px] text-[#1F1A1C]">
            {isPickedUp
              ? (order.pickedUpDateTimeText ?? order.pickedUpTimeText ?? "-")
              : (order.updatedAtText ?? order.transferDateTime ?? "-")}
          </span>
        </div>

        <div className="flex flex-row justify-between items-center gap-2 w-full">
          <span className="font-sans font-normal text-[12px] leading-[18px] text-[#6D6E70]">
            สถานะปัจจุบัน
          </span>
          {isPickedUp ? (
            <span className="font-sans font-semibold text-[12px] leading-[18px] text-[#16794C]">
              ● รับเสื้อแล้ว
            </span>
          ) : isReady ? (
            <span className="font-sans font-semibold text-[12px] leading-[18px] text-[#A67436]">
              ● พร้อมรับเสื้อ
            </span>
          ) : (
            <span className="font-sans font-semibold text-[12px] leading-[18px] text-[#625B5D]">
              ● รอตรวจสลิป
            </span>
          )}
        </div>
      </div>

      {/* 5. Eligibility Verification Banner */}
      {isPickedUp ? (
        <div className="box-border flex flex-row items-center px-[12px] py-[8px] w-full rounded-[8px] bg-[#E4F3EA] text-[#16794C]">
          <span className="font-sans font-semibold text-[12px] leading-[19px]">
            ✓ ส่งมอบเสื้อเรียบร้อยแล้ว {order.pickedUpTimeText ? `(เวลา ${order.pickedUpTimeText})` : ""}
          </span>
        </div>
      ) : isReady ? (
        <div className="box-border flex flex-row items-center px-[12px] py-[8px] w-full rounded-[8px] bg-[#E4F3EA] text-[#16794C]">
          <span className="font-sans font-semibold text-[12px] leading-[19px]">
            ✓ ตรวจสอบสิทธิ์เรียบร้อย · พร้อมรับเสื้อทันที
          </span>
        </div>
      ) : (
        <div className="box-border flex flex-row items-center px-[12px] py-[8px] w-full rounded-[8px] bg-[#FFF2D9] text-[#9A5B00]">
          <span className="font-sans font-semibold text-[12px] leading-[19px]">
            ! คำสั่งซื้อนี้ยังไม่อนุมัติสลิป ยังส่งมอบเสื้อไม่ได้
          </span>
        </div>
      )}

      {/* 6. Action Buttons Stack */}
      <div className="flex flex-col gap-[10px] w-full pt-[2px]">
        {isReady ? (
          <button
            type="button"
            disabled={isSubmitting}
            onClick={onMarkPickedUp}
            className="box-border flex flex-row justify-center items-center px-[16px] h-[46px] w-full rounded-[10px] bg-[#800020] hover:bg-[#6e001c] active:bg-[#5a0017] text-[#FFFFFF] font-sans font-semibold text-[14px] leading-[22px] border-0 cursor-pointer transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {isSubmitting ? "กำลังบันทึก..." : "✓ เปลี่ยนสถานะเป็น · รับเสื้อแล้ว"}
          </button>
        ) : isPickedUp ? (
          <button
            type="button"
            disabled={isSubmitting}
            onClick={onCancelPickup}
            className="box-border flex flex-row justify-center items-center px-[16px] h-[46px] w-full rounded-[10px] bg-[#FFFFFF] border-[1.5px] border-[#B42318] hover:bg-[#FCE8E6]/40 active:bg-[#FCE8E6] text-[#B42318] font-sans font-semibold text-[14px] leading-[22px] cursor-pointer transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {isSubmitting ? "กำลังบันทึก..." : "↺ ยกเลิกการรับเสื้อ (คืนสถานะพร้อมรับเสื้อ)"}
          </button>
        ) : (
          <button
            type="button"
            disabled
            className="box-border flex flex-row justify-center items-center px-[16px] h-[46px] w-full rounded-[10px] bg-[#F3EEEC] text-[#8E8688] font-sans font-semibold text-[14px] leading-[22px] border-0 cursor-not-allowed"
          >
            รอการอนุมัติสลิปก่อนส่งมอบ
          </button>
        )}

        <button
          type="button"
          onClick={onViewSlip}
          className="box-border flex flex-row justify-center items-center px-[16px] h-[42px] w-full rounded-[10px] bg-[#FFFFFF] border-[1.5px] border-[#800020] hover:bg-[#800020]/5 text-[#800020] font-sans font-semibold text-[13px] leading-[20px] cursor-pointer transition-colors"
        >
          ดูหลักฐานการชำระเงิน
        </button>
      </div>
    </aside>
  );
}

export { PickupDetail };

