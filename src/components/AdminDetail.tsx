"use client";

import React, { useState } from "react";
import Image from "next/image";
import StudentIdentityCard from "@/components/StudentIdentityCard";
import { UNIT_PRICE, type DeliveryMethod } from "@/lib/pricing";
import { formatFullShippingAddress } from "@/lib/shipping";
import type { AdminOrderHistoryItem, AdminOrderStatus } from "@/components/AdminOrderTable";

export interface AdminDetailProps {
  /**
   * หมายเลขคำสั่งซื้อ
   * @default "ENG-000123"
   */
  orderNumber?: string;

  /** ข้อมูลผู้สั่งซื้อ */
  studentName?: string;
  studentId?: string;
  studentEmail?: string;
  isExternal?: boolean;

  /** ประวัติการแก้ไขสลิปและการดำเนินการของแอดมิน */
  history?: AdminOrderHistoryItem[];
  onPreviewHistorySlip?: (item: Extract<AdminOrderHistoryItem, { kind: "slip" }>) => void;

  /**
   * หัวข้อการ์ดแบบกำหนดเอง (หากไม่ระบุจะแสดงเป็น "ตรวจสลิป {orderNumber}")
   * Figma: Kanit 600 SemiBold, 18px, Line-height: 27px, Color: #1E1A1B
   */
  title?: React.ReactNode;

  /**
   * URL รูปภาพสลิปโอนเงินจริง (หากไม่ระบุจะแสดง Placeholder Slip ตามสเปก Figma)
   */
  slipImageUrl?: string;
  slipImageAlt?: string;
  customSlipPreview?: React.ReactNode;

  /**
   * ปุ่มขยายดูภาพขนาดเต็ม
   * Figma: IBM Plex Sans Thai 600, 13px, Color: #800020
   */
  zoomLabel?: React.ReactNode;
  zoomIcon?: React.ReactNode;
  onZoomClick?: () => void;

  /**
   * ข้อมูลรายละเอียดการโอนเงิน
   */
  expectedAmount?: string | number;
  enteredAmount?: string | number;
  transferDateTime?: string;
  bankName?: string;
  deliveryMethod?: DeliveryMethod;
  shippingFee?: number;
  recipientName?: string | null;
  recipientPhone?: string | null;
  shippingAddress?: string | null;
  shippingPostalCode?: string | null;

  /**
   * สถานะความตรงกันของยอดเงิน (true = ยอดเงินตรงกับคำสั่งซื้อสีเขียว, false = ยอดไม่ตรงสีแดง)
   * @default true
   */
  isAmountMatched?: boolean;
  verificationText?: React.ReactNode;
  verificationIcon?: React.ReactNode;
  rejectionReason?: string | null;
  /** คำสั่งซื้ออื่นที่สลิปหน้าตาเหมือนกัน — แสดงคำเตือนให้ตรวจละเอียดก่อนอนุมัติ */
  duplicateSlipOrderNumbers?: string[];

  /**
   * ปุ่มดำเนินการ (อนุมัติ / ปฏิเสธ)
   */
  approveLabel?: React.ReactNode;
  approveIcon?: React.ReactNode;
  onApprove?: () => void;
  isApproving?: boolean;

  rejectLabel?: React.ReactNode;
  rejectIcon?: React.ReactNode;
  onReject?: () => void;
  isRejecting?: boolean;

  disabled?: boolean;

  /**
   * ปุ่มปิด (icon/x) ที่มุมขวาบน
   */
  onClose?: () => void;
  closeIcon?: React.ReactNode;
  embedded?: boolean;

  /** คลาส CSS เพิ่มเติม */
  className?: string;
}

/**
 * Default Slip Placeholder ตาม Figma CSS:
 * Width: 292px, Height: 360px, Padding: 43px 44px 0px, Gap: 18px
 * Background: #F3EEEC, Border: 1px solid #E6DDDA, Radius: 6px
 */
function DefaultSlipPlaceholder() {
  return (
    <div className="box-border flex flex-col items-start pt-[36px] px-[28px] pb-0 gap-[14px] w-full h-[300px] bg-surface-sunken border border-line rounded-[6px] shrink-0 overflow-hidden">
      {/* แถบสีเขียวหัวสลิป (BG #1B7A43, Radius 2px) */}
      <div className="w-[110px] h-[24px] bg-[#1B7A43] rounded-[2px] shrink-0" />
      {/* เส้นข้อความจำลอง 5 เส้น */}
      <div className="w-[154px] h-[11px] bg-line-strong rounded-[2px] shrink-0" />
      <div className="w-[110px] h-[11px] bg-line-strong rounded-[2px] shrink-0" />
      <div className="w-[132px] h-[11px] bg-line-strong rounded-[2px] shrink-0" />
      <div className="w-[88px] h-[11px] bg-line-strong rounded-[2px] shrink-0" />
      <div className="w-[143px] h-[11px] bg-line-strong rounded-[2px] shrink-0" />
    </div>
  );
}

/**
 * AdminDetail Component (Slip Review Panel - Horizontal Layout)
 * - Outer Container: Padding 24px, Gap 16px, BG #FFFFFF, Border 1px #E6DDDA, Radius 16px
 * - Header: Height 27px, Title Kanit 600 18px #1E1A1B, Close Icon 20x20px #625B5D
 * - Content Area (Side-by-side):
 *   - Left: Slip Preview (210x300px) + Zoom Link
 *   - Right: Payment Info (#FAF7F5, Radius 12px) + Verification Banner (#E4F3EA/#FCE8E6) + Action Buttons (#800020 & #B42318)
 */
function formatStatusText(status?: AdminOrderStatus): string {
  if (status === "verified") return "อนุมัติแล้ว";
  if (status === "rejected") return "ข้อมูลไม่ถูกต้อง";
  if (status === "cancelled") return "ยกเลิกแล้ว";
  return "รอตรวจสอบ";
}

export default function AdminDetail({
  orderNumber = "ENG-000123",
  title,
  studentName,
  studentId,
  studentEmail,
  isExternal,
  history = [],
  onPreviewHistorySlip,
  slipImageUrl,
  slipImageAlt = "รูปภาพสลิปโอนเงิน",
  customSlipPreview,
  zoomLabel = "ดูภาพขนาดเต็ม",
  zoomIcon,
  onZoomClick,
  expectedAmount = `${UNIT_PRICE.toFixed(2)} บาท`,
  enteredAmount = `${UNIT_PRICE.toFixed(2)} บาท`,
  transferDateTime = "07/11/2569 14:32",
  bankName = "กสิกรไทย",
  deliveryMethod = "pickup",
  shippingFee = 0,
  recipientName,
  recipientPhone,
  shippingAddress,
  shippingPostalCode,
  isAmountMatched = true,
  verificationText,
  duplicateSlipOrderNumbers,
  verificationIcon,
  rejectionReason,
  approveLabel = "อนุมัติการชำระเงิน",
  approveIcon,
  onApprove,
  isApproving = false,
  rejectLabel = "ปฏิเสธสลิป",
  rejectIcon,
  onReject,
  isRejecting = false,
  disabled = false,
  onClose,
  closeIcon,
  embedded = false,
  className = "",
}: AdminDetailProps) {
  const [isHistoryOpen, setIsHistoryOpen] = useState(false);
  const displayTitle = title ?? `ตรวจสลิป ${orderNumber}`;
  const slipEditCount = history.filter((item) => item.kind === "slip").length;

  const defaultVerificationText = isAmountMatched
    ? "ยอดเงินตรงกับคำสั่งซื้อ"
    : "ยอดเงินไม่ตรงกับคำสั่งซื้อ";

  return (
    <aside
      className={`box-border flex flex-col items-start p-4 sm:p-[24px] gap-[16px] w-full bg-white shrink-0 ${
        embedded ? "" : "max-w-[550px] border border-line rounded-[16px] shadow-card"
      } ${className}`}
    >
      {/* 1. Header Row (Height 27px, Space-between, Items-center) */}
      <div className="flex flex-row justify-between items-center p-0 w-full h-[27px] self-stretch shrink-0">
        <h2 className="font-heading font-semibold text-[18px] leading-[27px] text-ink m-0 truncate">
          {displayTitle}
        </h2>

        <button
          type="button"
          onClick={onClose}
          title="ปิดหน้าต่าง"
          aria-label="ปิดหน้าต่าง"
          className="flex items-center justify-center w-[20px] h-[20px] text-ink-soft hover:text-ink transition-colors cursor-pointer bg-transparent border-0 p-0 shrink-0"
        >
          {closeIcon ? (
            closeIcon
          ) : (
            <svg
              width="20"
              height="20"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.8"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <line x1="18" y1="6" x2="6" y2="18" />
              <line x1="6" y1="6" x2="18" y2="18" />
            </svg>
          )}
        </button>
      </div>

      {/* 2. Student Identity Card (เหมือนหน้า PickupDetail) */}
      {studentName && (
        <StudentIdentityCard
          studentName={studentName}
          studentId={studentId}
          studentEmail={studentEmail}
          isExternal={isExternal}
        />
      )}

      {/* 3. Side-by-Side Body: ฝั่งซ้าย (รูปสลิป + ดูภาพเต็ม) | ฝั่งขวา (รายละเอียด + สถานะ + ปุ่ม Action) */}
      <div className="flex flex-col sm:flex-row items-stretch gap-[16px] w-full">
        {/* ฝั่งซ้าย: รูปสลิป + ปุ่มดูภาพขนาดเต็ม */}
        <div className="flex flex-col items-start gap-[10px] w-full sm:w-[210px] shrink-0">
          {customSlipPreview ? (
            customSlipPreview
          ) : slipImageUrl ? (
            <div
              onClick={onZoomClick}
              className="relative w-full h-[220px] sm:h-[300px] bg-surface-sunken border border-line rounded-[6px] overflow-hidden shrink-0 cursor-pointer group"
            >
              <Image
                src={slipImageUrl}
                alt={slipImageAlt}
                fill
                sizes="210px"
                // ให้เบราว์เซอร์โหลดรูปเองพร้อม cookie ล็อกอิน (รูปสลิปต้องล็อกอินก่อนถึงดูได้)
                unoptimized
                className="object-contain group-hover:scale-[1.02] transition-transform duration-200"
              />
            </div>
          ) : (
            <DefaultSlipPlaceholder />
          )}

          {/* ปุ่มดูภาพขนาดเต็ม */}
          <button
            type="button"
            onClick={onZoomClick}
            className="flex flex-row items-center p-0 gap-[6px] h-[21px] text-burgundy hover:opacity-80 transition-opacity cursor-pointer bg-transparent border-0 shrink-0 select-none"
          >
            <span className="w-[16px] h-[16px] flex items-center justify-center shrink-0">
              {zoomIcon ? (
                zoomIcon
              ) : (
                <svg
                  width="16"
                  height="16"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.8"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  aria-hidden="true"
                >
                  <circle cx="11" cy="11" r="8" />
                  <line x1="21" y1="21" x2="16.65" y2="16.65" />
                  <line x1="11" y1="8" x2="11" y2="14" />
                  <line x1="8" y1="11" x2="14" y2="11" />
                </svg>
              )}
            </span>
            <span className="font-sans font-semibold text-[13px] leading-[21px] whitespace-nowrap">
              {zoomLabel}
            </span>
          </button>
        </div>

        {/* ฝั่งขวา: ข้อมูลสลิป + แถบตรวจสอบยอด + ปุ่ม Action */}
        <div className="flex flex-col justify-between gap-[12px] flex-1 min-w-0">
          <div className="flex flex-col gap-[12px] w-full">
            {/* Payment Details Box (Padding 14px, Gap 10px, BG #FAF7F5, Radius 12px) */}
            <div className="box-border flex flex-col items-start px-[14px] py-[14px] gap-[10px] w-full bg-page rounded-[12px] self-stretch shrink-0">
              {/* Row 1: ยอดที่ต้องชำระ */}
              <div className="flex flex-row justify-between items-start gap-2 w-full min-h-[21px] self-stretch">
                <span className="font-sans font-normal text-[13px] leading-[21px] text-ink-soft shrink-0">
                  ยอดที่ต้องชำระ
                </span>
                <span className="font-sans font-semibold text-[13px] leading-[21px] text-ink text-right min-w-0 break-words">
                  {expectedAmount}
                </span>
              </div>

              {/* Row 2: ยอดในสลิป (ผู้ใช้กรอก) */}
              <div className="flex flex-row justify-between items-start gap-2 w-full min-h-[21px] self-stretch">
                <span className="font-sans font-normal text-[13px] leading-[21px] text-ink-soft shrink-0">
                  ยอดในสลิป (ผู้ใช้กรอก)
                </span>
                <span className="font-sans font-semibold text-[13px] leading-[21px] text-ink text-right min-w-0 break-words">
                  {enteredAmount}
                </span>
              </div>

              {/* Row 3: วันเวลาโอน */}
              <div className="flex flex-row justify-between items-start gap-2 w-full min-h-[21px] self-stretch">
                <span className="font-sans font-normal text-[13px] leading-[21px] text-ink-soft shrink-0">
                  วันเวลาโอน
                </span>
                <span className="font-sans font-semibold text-[13px] leading-[21px] text-ink text-right min-w-0 break-words">
                  {transferDateTime}
                </span>
              </div>

              {/* Row 4: ธนาคาร */}
              <div className="flex flex-row justify-between items-start gap-2 w-full min-h-[21px] self-stretch">
                <span className="font-sans font-normal text-[13px] leading-[21px] text-ink-soft shrink-0">
                  ธนาคาร
                </span>
                <span className="font-sans font-semibold text-[13px] leading-[21px] text-ink text-right min-w-0 break-words">
                  {bankName}
                </span>
              </div>

              {/* Row 5: วิธีรับเสื้อ / ค่าจัดส่ง */}
              <div className="flex flex-row justify-between items-start gap-2 w-full min-h-[21px] self-stretch">
                <span className="font-sans font-normal text-[13px] leading-[21px] text-ink-soft shrink-0">
                  วิธีรับเสื้อ
                </span>
                <span className="font-sans font-semibold text-[13px] leading-[21px] text-ink text-right min-w-0 break-words">
                  {deliveryMethod === "shipping"
                    ? `จัดส่งพัสดุ (+${shippingFee} บาท)`
                    : "รับด้วยตนเอง (ฟรี)"}
                </span>
              </div>
            </div>

            {/* ที่อยู่จัดส่งพัสดุ (แสดงเฉพาะคำสั่งซื้อแบบจัดส่ง) */}
            {deliveryMethod === "shipping" && (
              <div className="box-border flex flex-col gap-[4px] px-[14px] py-[10px] w-full rounded-[12px] border border-line bg-page">
                <span className="font-sans font-semibold text-[12px] leading-[18px] text-ink">
                  ที่อยู่จัดส่งพัสดุ
                </span>
                <span className="font-sans font-medium text-[12px] leading-[18px] text-ink">
                  {recipientName ?? "—"} · {recipientPhone ?? "—"}
                </span>
                <p className="font-sans font-normal text-[12px] leading-[18px] text-ink-soft m-0 break-words">
                  {shippingAddress && shippingPostalCode
                    ? formatFullShippingAddress({ shippingAddress, shippingPostalCode })
                    : shippingAddress ?? "—"}
                </p>
              </div>
            )}

            {/* Verification Status Banner (Padding 8px 12px, Gap 8px, Height 37px, BG #E4F3EA/#FCE8E6, Radius 10px) */}
            <div
              className={`box-border flex flex-row items-center px-[12px] py-[8px] gap-[8px] w-full h-[37px] rounded-[10px] self-stretch shrink-0 ${
                isAmountMatched
                  ? "bg-[#E4F3EA] text-[#1B7A43]"
                  : "bg-[#FCE8E6] text-[#B42318]"
              }`} >
                
              <span className="w-[16px] h-[16px] flex items-center justify-center shrink-0">
                {verificationIcon ? (
                  verificationIcon
                ) : isAmountMatched ? (
                  <svg
                    width="16"
                    height="16"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.8"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    aria-hidden="true"
                  >
                    <polyline points="20 6 9 17 4 12" />
                  </svg>
                ) : (
                  <svg
                    width="16"
                    height="16"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.8"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    aria-hidden="true"
                  >
                    <circle cx="12" cy="12" r="10" />
                    <line x1="12" y1="8" x2="12" y2="12" />
                    <line x1="12" y1="16" x2="12.01" y2="16" />
                  </svg>
                )}
              </span>
              <span className="font-sans font-semibold text-[13px] leading-[21px] truncate">
                {verificationText ?? defaultVerificationText}
              </span>
            </div>

            {duplicateSlipOrderNumbers && duplicateSlipOrderNumbers.length > 0 && (
              <div role="note" className="box-border flex flex-col gap-[4px] px-[12px] py-[10px] w-full rounded-[10px] bg-[#FFF2D9] border border-[#F3D9A8] text-[#8A4A12]">
                <span className="font-sans font-semibold text-[12px] leading-[18px]">
                  สลิปนี้หน้าตาเหมือนสลิปของคำสั่งซื้ออื่น
                </span>
                <p className="font-sans font-normal text-[13px] leading-[20px] m-0 break-words">
                  วันเวลาโอน ยอดเงิน และธนาคารตรงกับ {duplicateSlipOrderNumbers.join(", ")} — ตรวจรูปสลิปและเลขอ้างอิงให้ละเอียดก่อนอนุมัติ
                </p>
              </div>
            )}

            {rejectionReason && (
              <div className="box-border flex flex-col gap-[4px] px-[12px] py-[10px] w-full rounded-[10px] bg-[#FCE8E6] border border-[#F5C2C0] text-[#B42318]">
                <span className="font-sans font-semibold text-[12px] leading-[18px]">
                  เหตุผลที่ปฏิเสธสลิป
                </span>
                <p className="font-sans font-normal text-[13px] leading-[20px] m-0 break-words whitespace-pre-wrap">
                  {rejectionReason}
                </p>
              </div>
            )}
          </div>

          <div className="flex flex-col gap-[10px] w-full mb-[4px]">
            {/* Primary Approve Button (Height 50px, BG #800020, Radius 12px) */}
            <button
              type="button"
              disabled={disabled || isApproving || isRejecting}
              onClick={onApprove}
              className="box-border flex flex-row justify-center items-center px-[20px] py-[12px] gap-[8px] w-full h-[50px] bg-burgundy hover:bg-burgundy-hover active:bg-burgundy-deep rounded-[12px] self-stretch shrink-0 transition-colors cursor-pointer border-0 disabled:opacity-50 disabled:cursor-not-allowed select-none"
            >
              {approveIcon && <span className="shrink-0 text-white">{approveIcon}</span>}
              <span className="font-sans font-semibold text-[16px] leading-[26px] text-white whitespace-nowrap">
                {isApproving ? "กำลังดำเนินการ..." : approveLabel}
              </span>
            </button>

            {/* Secondary Reject Button (Height 52px, BG #FFFFFF, Border 1.5px #B42318, Radius 12px) */}
            <button
              type="button"
              disabled={disabled || isApproving || isRejecting}
              onClick={onReject}
              className="box-border flex flex-row justify-center items-center px-[20px] py-[12px] gap-[8px] w-full h-[52px] bg-white border-[1.5px] border-[#B42318] hover:bg-[#FCE8E6]/40 active:bg-[#FCE8E6] rounded-[12px] self-stretch shrink-0 transition-colors cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed select-none"
            >
              {rejectIcon && <span className="shrink-0 text-[#B42318]">{rejectIcon}</span>}
              <span className="font-sans font-semibold text-[16px] leading-[26px] text-[#B42318] whitespace-nowrap">
                {isRejecting ? "กำลังดำเนินการ..." : rejectLabel}
              </span>
            </button>
          </div>
        </div>
      </div>

      {/* 4. Collapsible Order Revision & Admin Action History */}
      {history.length > 0 && (
        <div className="w-full rounded-[12px] border border-line bg-page overflow-hidden">
          <button
            type="button"
            onClick={() => setIsHistoryOpen((prev) => !prev)}
            aria-expanded={isHistoryOpen}
            className="flex w-full items-center justify-between gap-2 px-[14px] py-[10px] bg-transparent border-0 text-left cursor-pointer hover:bg-surface-sunken transition-colors"
          >
            <div className="flex flex-wrap items-center gap-2 min-w-0">
              <span className="font-sans font-semibold text-[13px] leading-[20px] text-ink">
                ประวัติคำสั่งซื้อ ({history.length})
              </span>
              {slipEditCount > 1 && (
                <span className="inline-flex items-center rounded-full bg-[#FFF2D9] px-2 py-0.5 font-sans font-semibold text-[11px] leading-[16px] text-[#9A5B00]">
                  ส่งสลิป {slipEditCount} ครั้ง
                </span>
              )}
            </div>
            <svg
              width="16"
              height="16"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
              className={`shrink-0 text-ink-soft transition-transform duration-150 ${isHistoryOpen ? "rotate-180" : ""}`}
            >
              <path d="m6 9 6 6 6-6" />
            </svg>
          </button>

          {isHistoryOpen && (
            <ul className="m-0 list-none border-t border-line bg-white p-3 flex flex-col gap-2 max-h-[240px] overflow-y-auto [scrollbar-width:thin]">
              {history.map((item) =>
                item.kind === "slip" ? (
                  <li
                    key={item.id}
                    className="flex flex-wrap items-center justify-between gap-2 rounded-[10px] border border-line bg-page px-3 py-2"
                  >
                    <div className="flex flex-col min-w-0 flex-1 gap-0.5">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span
                          className={`inline-flex items-center rounded-full px-2 py-0.5 font-sans font-semibold text-[11px] leading-[16px] ${
                            item.isLatest
                              ? "bg-[#EAF1FB] text-[#1F4E99]"
                              : "bg-surface-sunken text-ink-soft"
                          }`}
                        >
                          {item.isLatest ? "สลิปล่าสุด" : "สลิปเดิม"}
                        </span>
                        <span className="font-sans text-[11px] text-ink-soft">
                          ส่งเมื่อ {item.createdAtText}
                        </span>
                      </div>
                      <span className="font-sans font-medium text-[12px] leading-[18px] text-ink break-words">
                        {item.amountText} · {item.bankName} · โอน {item.transferDateTime}
                      </span>
                    </div>
                    {onPreviewHistorySlip ? (
                      <button
                        type="button"
                        onClick={() => onPreviewHistorySlip(item)}
                        className="shrink-0 rounded-lg border border-line bg-white px-2.5 py-1 font-sans font-semibold text-[12px] text-burgundy hover:bg-burgundy-tint cursor-pointer"
                      >
                        ดูไฟล์
                      </button>
                    ) : (
                      <a
                        href={item.slipUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="shrink-0 rounded-lg border border-line bg-white px-2.5 py-1 font-sans font-semibold text-[12px] text-burgundy hover:bg-burgundy-tint no-underline"
                      >
                        ดูไฟล์
                      </a>
                    )}
                  </li>
                ) : (
                  <li
                    key={item.id}
                    className="flex flex-col gap-0.5 rounded-[10px] border border-line bg-white px-3 py-2"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="font-sans font-semibold text-[12px] leading-[18px] text-ink">
                        {item.action === "order_status_changed"
                          ? `${item.adminName} · ${formatStatusText(item.fromStatus)} → ${formatStatusText(item.toStatus)}`
                          : item.action === "order_edited"
                            ? `${item.adminName} · แก้ไขคำสั่งซื้อ (Super Admin)`
                            : item.action === "order_shipped"
                              ? `${item.adminName} · ${item.shipped ? `จัดส่งพัสดุแล้ว (${item.trackingNumber ?? "—"})` : "ยกเลิกการจัดส่งพัสดุ"}`
                              : `${item.adminName} · ${item.pickedUp ? "บันทึกรับเสื้อแล้ว" : "ยกเลิกการรับเสื้อ"}`}
                      </span>
                      <span className="font-sans text-[11px] text-ink-soft">
                        {item.createdAtText}
                      </span>
                    </div>
                  </li>
                )
              )}
            </ul>
          )}
        </div>
      )}
    </aside>
  );
}

export { AdminDetail };

