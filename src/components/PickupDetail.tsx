"use client";

import React, { useState } from "react";
import { parseSizeQuantityText } from "@/lib/pricing";
import { formatFullShippingAddress } from "@/lib/shipping";
import StudentIdentityCard from "@/components/StudentIdentityCard";
import type { PickupOrderRecord } from "@/components/PickupOrderTable";

export interface PickupDetailProps {
  order: PickupOrderRecord;
  formattedAmount: string;
  isSubmitting?: boolean;
  onMarkPickedUp?: () => void;
  onCancelPickup?: () => void;
  onMarkShipped?: (trackingNumber: string) => void;
  onCancelShipping?: () => void;
  onViewSlip?: () => void;
  onClose?: () => void;
  embedded?: boolean;
  className?: string;
}

function parseSizeAndQuantity(order: PickupOrderRecord): { size: string; quantity: number } {
  if (order.size && typeof order.quantity === "number") {
    return { size: order.size, quantity: order.quantity };
  }
  const parsed = parseSizeQuantityText(order.sizeText);
  if (parsed) {
    return parsed;
  }
  return { size: order.sizeText, quantity: 1 };
}

/**
 * PickupDetail Component (Right Inspector Panel — ส่งมอบเสื้อ / จัดส่งพัสดุ)
 * รองรับทั้งคำสั่งซื้อแบบรับเองที่สำนักวิชาฯ และแบบจัดส่งทางพัสดุพร้อมกรอก/แก้ไขเลขพัสดุ
 */
export default function PickupDetail({
  order,
  formattedAmount,
  isSubmitting = false,
  onMarkPickedUp,
  onCancelPickup,
  onMarkShipped,
  onCancelShipping,
  onViewSlip,
  onClose,
  embedded = false,
  className = "",
}: PickupDetailProps) {
  const { size, quantity } = parseSizeAndQuantity(order);
  const isShipping = order.deliveryMethod === "shipping";
  const isPickedUp = !isShipping && order.status === "verified" && Boolean(order.pickedUpAtIso);
  const isReadyPickup = !isShipping && order.status === "verified" && !order.pickedUpAtIso;
  const isShipped = isShipping && order.status === "verified" && Boolean(order.shippedAtIso);
  const isReadyShipping = isShipping && order.status === "verified" && !order.shippedAtIso;

  const [trackingInput, setTrackingInput] = useState(order.trackingNumber ?? "");
  const [trackingError, setTrackingError] = useState("");
  const [copiedAddress, setCopiedAddress] = useState(false);

  const fullAddress =
    order.shippingAddress && order.shippingPostalCode
      ? formatFullShippingAddress({
          shippingAddress: order.shippingAddress,
          shippingPostalCode: order.shippingPostalCode,
        })
      : order.shippingAddress ?? "—";

  const copyShippingAddress = async () => {
    const lines = [
      order.recipientName ?? order.studentName,
      order.recipientPhone ? `โทร. ${order.recipientPhone}` : "",
      fullAddress,
    ].filter(Boolean);
    try {
      await navigator.clipboard.writeText(lines.join("\n"));
      setCopiedAddress(true);
      setTimeout(() => setCopiedAddress(false), 2000);
    } catch {
      // ignore clipboard errors
    }
  };

  const handleSubmitShipping = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const trimmed = trackingInput.trim();
    if (!trimmed) {
      setTrackingError("กรุณากรอกเลขพัสดุก่อนยืนยันการจัดส่ง");
      return;
    }
    if (trimmed.length > 64) {
      setTrackingError("เลขพัสดุต้องไม่เกิน 64 ตัวอักษร");
      return;
    }
    setTrackingError("");
    onMarkShipped?.(trimmed);
  };

  const trackingChanged =
    trackingInput.trim().length > 0 &&
    trackingInput.trim() !== (order.trackingNumber ?? "").trim();

  return (
    <aside
      className={`box-border flex flex-col items-start p-4 sm:p-[20px] gap-[14px] w-full bg-white shrink-0 ${
        embedded ? "" : "border border-line rounded-[16px] shadow-card"
      } ${className}`}
    >
      {/* 1. Inspector Header */}
      <div className="flex flex-row justify-between items-center w-full">
        <div className="flex items-center gap-2 min-w-0">
          <h2 className="font-heading font-semibold text-[16px] leading-[24px] text-ink m-0 truncate">
            {isShipping ? `จัดส่งพัสดุ ${order.orderNumber}` : `ส่งมอบเสื้อ ${order.orderNumber}`}
          </h2>
          <span
            className={`inline-flex shrink-0 items-center rounded-full px-2 py-0.5 font-sans font-semibold text-[11px] leading-[16px] ${
              isShipping ? "bg-[#EAF1FB] text-[#1F4E99]" : "bg-surface-sunken text-ink-soft"
            }`}
          >
            {isShipping ? "พัสดุ" : "รับเอง"}
          </span>
        </div>
        <button
          type="button"
          onClick={onClose}
          title="ปิดหน้าต่าง"
          aria-label="ปิดหน้าต่าง"
          className="flex items-center justify-center w-[24px] h-[24px] text-muted hover:text-ink transition-colors cursor-pointer bg-transparent border-0 p-0 shrink-0"
        >
          ✕
        </button>
      </div>

      {/* 2. Student Identity Card */}
      <StudentIdentityCard
        studentName={order.studentName}
        studentId={order.studentId}
        studentEmail={order.studentEmail}
        isExternal={order.isExternal}
      />

      {/* 3. Visual Shirt Size Pick Box */}
      <div className="box-border flex flex-col items-center justify-center px-[20px] py-[14px] gap-[6px] w-full bg-[#FBF4F6] border-[1.5px] border-burgundy rounded-[12px] text-center">
        <div className="inline-flex items-center px-[12px] py-[4px] rounded-full bg-white border border-line">
          <span className="font-sans font-medium text-[11px] leading-[16px] text-muted">
            {isShipping ? "รายการเสื้อที่ต้องแพ็กจัดส่ง" : "รายการเสื้อที่ต้องหยิบส่งมอบ"}
          </span>
        </div>
        <div className="font-heading font-semibold text-[24px] leading-[30px] text-burgundy">
          ไซซ์ {size} × {quantity} ตัว
        </div>
        <div className="font-sans font-normal text-[12px] leading-[18px] text-muted">
          เสื้อโปโลสำนักวิชาวิศวกรรมศาสตร์ (สีเลือดหมู)
        </div>
      </div>

      {/* 3.5 Shipping Address Card (เฉพาะจัดส่งพัสดุ) */}
      {isShipping && (
        <div className="box-border flex flex-col gap-[8px] px-[14px] py-[12px] w-full rounded-[12px] border border-line bg-page">
          <div className="flex items-center justify-between gap-2">
            <span className="font-sans font-semibold text-[12px] leading-[18px] text-ink">
              ที่อยู่จัดส่งพัสดุ
            </span>
            <button
              type="button"
              onClick={copyShippingAddress}
              className="rounded-[6px] border border-line bg-white px-2.5 py-1 font-sans font-semibold text-[11px] leading-[16px] text-burgundy hover:bg-burgundy-tint cursor-pointer transition-colors"
            >
              {copiedAddress ? "คัดลอกแล้ว ✓" : "คัดลอกที่อยู่"}
            </button>
          </div>
          <div className="flex flex-col gap-0.5 text-[12px] leading-[19px]">
            <span className="font-sans font-semibold text-ink">
              {order.recipientName ?? "—"} · {order.recipientPhone ?? "—"}
            </span>
            <p className="font-sans font-normal text-ink-soft m-0 break-words">{fullAddress}</p>
          </div>
        </div>
      )}

      {/* 4. Verification Summary Rows */}
      <div className="flex flex-col gap-[8px] w-full pt-[2px]">
        <div className="flex flex-row justify-between items-start gap-2 w-full">
          <span className="font-sans font-normal text-[12px] leading-[18px] text-muted shrink-0">
            เลขที่คำสั่งซื้อ
          </span>
          <span className="font-sans font-medium text-[12px] leading-[18px] text-ink text-right min-w-0 break-words">
            {order.orderNumber}
          </span>
        </div>

        <div className="flex flex-row justify-between items-start gap-2 w-full">
          <span className="font-sans font-normal text-[12px] leading-[18px] text-muted shrink-0">
            ช่องทางรับเสื้อ
          </span>
          <span className="font-sans font-medium text-[12px] leading-[18px] text-ink text-right min-w-0 break-words">
            {isShipping
              ? `จัดส่งพัสดุ (ค่าส่ง ${order.shippingFee ?? 0} บาท)`
              : "รับด้วยตนเอง (ฟรี)"}
          </span>
        </div>

        <div className="flex flex-row justify-between items-start gap-2 w-full">
          <span className="font-sans font-normal text-[12px] leading-[18px] text-muted shrink-0">
            สถานะชำระเงิน
          </span>
          <span className="font-sans font-semibold text-[12px] leading-[18px] text-ink text-right min-w-0 break-words">
            {order.status === "verified"
              ? `ชำระแล้ว (${formattedAmount})`
              : order.status === "pending"
                ? `รอตรวจสลิป (${formattedAmount})`
                : `สลิปไม่ถูกต้อง (${formattedAmount})`}
          </span>
        </div>

        <div className="flex flex-row justify-between items-start gap-2 w-full">
          <span className="font-sans font-normal text-[12px] leading-[18px] text-muted shrink-0">
            {isShipped ? "จัดส่งพัสดุเมื่อ" : isPickedUp ? "รับเสื้อเมื่อ" : "อนุมัติสลิปเมื่อ"}
          </span>
          <span className="font-sans font-medium text-[12px] leading-[18px] text-ink text-right min-w-0 break-words">
            {isShipped
              ? (order.shippedDateTimeText ?? order.shippedTimeText ?? "-")
              : isPickedUp
                ? (order.pickedUpDateTimeText ?? order.pickedUpTimeText ?? "-")
                : (order.updatedAtText ?? order.transferDateTime ?? "-")}
          </span>
        </div>

        <div className="flex flex-row justify-between items-start gap-2 w-full">
          <span className="font-sans font-normal text-[12px] leading-[18px] text-muted shrink-0">
            สถานะปัจจุบัน
          </span>
          {isShipped ? (
            <span className="font-sans font-semibold text-[12px] leading-[18px] text-[#16794C] text-right">
              ● จัดส่งพัสดุแล้ว
            </span>
          ) : isReadyShipping ? (
            <span className="font-sans font-semibold text-[12px] leading-[18px] text-gold text-right">
              ● รอจัดส่งพัสดุ
            </span>
          ) : isPickedUp ? (
            <span className="font-sans font-semibold text-[12px] leading-[18px] text-[#16794C] text-right">
              ● รับเสื้อแล้ว
            </span>
          ) : isReadyPickup ? (
            <span className="font-sans font-semibold text-[12px] leading-[18px] text-gold text-right">
              ● พร้อมรับเสื้อ
            </span>
          ) : (
            <span className="font-sans font-semibold text-[12px] leading-[18px] text-ink-soft text-right">
              ● รอตรวจสลิป
            </span>
          )}
        </div>
      </div>

      {/* 5. Eligibility Verification Banner */}
      {isShipped ? (
        <div className="box-border flex flex-col gap-0.5 px-[12px] py-[8px] w-full rounded-[8px] bg-[#E4F3EA] text-[#16794C]">
          <span className="font-sans font-semibold text-[12px] leading-[19px]">
            ✓ จัดส่งพัสดุเรียบร้อยแล้ว {order.shippedTimeText ? `(เวลา ${order.shippedTimeText})` : ""}
          </span>
          {order.trackingNumber && (
            <span className="font-mono text-[12px] font-bold break-all">
              เลขพัสดุ: {order.trackingNumber}
            </span>
          )}
        </div>
      ) : isReadyShipping ? (
        <div className="box-border flex flex-row items-center px-[12px] py-[8px] w-full rounded-[8px] bg-[#E4F3EA] text-[#16794C]">
          <span className="font-sans font-semibold text-[12px] leading-[19px]">
            ✓ อนุมัติสลิปแล้ว · พร้อมแพ็กและกรอกเลขพัสดุจัดส่ง
          </span>
        </div>
      ) : isPickedUp ? (
        <div className="box-border flex flex-row items-center px-[12px] py-[8px] w-full rounded-[8px] bg-[#E4F3EA] text-[#16794C]">
          <span className="font-sans font-semibold text-[12px] leading-[19px]">
            ✓ ส่งมอบเสื้อเรียบร้อยแล้ว {order.pickedUpTimeText ? `(เวลา ${order.pickedUpTimeText})` : ""}
          </span>
        </div>
      ) : isReadyPickup ? (
        <div className="box-border flex flex-row items-center px-[12px] py-[8px] w-full rounded-[8px] bg-[#E4F3EA] text-[#16794C]">
          <span className="font-sans font-semibold text-[12px] leading-[19px]">
            ✓ ตรวจสอบสิทธิ์เรียบร้อย · พร้อมรับเสื้อทันที
          </span>
        </div>
      ) : (
        <div className="box-border flex flex-row items-center px-[12px] py-[8px] w-full rounded-[8px] bg-[#FFF2D9] text-[#9A5B00]">
          <span className="font-sans font-semibold text-[12px] leading-[19px]">
            ! คำสั่งซื้อนี้ยังไม่อนุมัติสลิป ยัง{isShipping ? "จัดส่งพัสดุ" : "ส่งมอบเสื้อ"}ไม่ได้
          </span>
        </div>
      )}

      {/* 6. Action Buttons Stack */}
      <div className="flex flex-col gap-[10px] w-full pt-[2px]">
        {isShipping ? (
          isReadyShipping || isShipped ? (
            <>
              <form onSubmit={handleSubmitShipping} className="flex flex-col gap-[8px] w-full">
                <label
                  htmlFor={`tracking-input-${order.id}`}
                  className="font-sans font-semibold text-[12px] leading-[18px] text-ink"
                >
                  เลขพัสดุ (Tracking Number) <span className="text-[#B42318]">*</span>
                </label>
                <input
                  id={`tracking-input-${order.id}`}
                  type="text"
                  value={trackingInput}
                  onChange={(e) => {
                    setTrackingInput(e.target.value);
                    if (trackingError) setTrackingError("");
                  }}
                  maxLength={64}
                  disabled={isSubmitting}
                  placeholder="เช่น EF123456789TH หรือ TH012345678"
                  className="h-[42px] w-full rounded-[10px] border border-line-strong bg-white px-3 font-mono text-[13px] text-ink outline-none focus:border-burgundy disabled:bg-page"
                />
                {trackingError && (
                  <p className="font-sans text-[12px] text-[#B42318] m-0" role="alert">
                    {trackingError}
                  </p>
                )}
                {isReadyShipping ? (
                  <button
                    type="submit"
                    disabled={isSubmitting}
                    className="box-border flex flex-row justify-center items-center px-[16px] py-2.5 min-h-[46px] w-full rounded-[10px] bg-burgundy hover:bg-burgundy-hover active:bg-burgundy-deep text-white font-sans font-semibold text-[14px] leading-[22px] text-center border-0 cursor-pointer transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    {isSubmitting ? "กำลังบันทึก..." : "✓ ยืนยันจัดส่งพัสดุ"}
                  </button>
                ) : (
                  <button
                    type="submit"
                    disabled={isSubmitting || !trackingChanged}
                    className="box-border flex flex-row justify-center items-center px-[16px] py-2.5 min-h-[44px] w-full rounded-[10px] bg-burgundy hover:bg-burgundy-hover active:bg-burgundy-deep text-white font-sans font-semibold text-[14px] leading-[22px] text-center border-0 cursor-pointer transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
                  >
                    {isSubmitting ? "กำลังบันทึก..." : "อัปเดตเลขพัสดุ"}
                  </button>
                )}
              </form>
              {isShipped && (
                <button
                  type="button"
                  disabled={isSubmitting}
                  onClick={onCancelShipping}
                  className="box-border flex flex-row justify-center items-center px-[16px] py-2.5 min-h-[44px] w-full rounded-[10px] bg-white border-[1.5px] border-[#B42318] hover:bg-[#FCE8E6]/40 active:bg-[#FCE8E6] text-[#B42318] font-sans font-semibold text-[13px] leading-[20px] text-center cursor-pointer transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {isSubmitting ? "กำลังบันทึก..." : "↺ ยกเลิกสถานะจัดส่งพัสดุ"}
                </button>
              )}
            </>
          ) : (
            <button
              type="button"
              disabled
              className="box-border flex flex-row justify-center items-center px-[16px] py-2.5 min-h-[46px] w-full rounded-[10px] bg-surface-sunken text-ink-faint font-sans font-semibold text-[14px] leading-[22px] text-center border-0 cursor-not-allowed"
            >
              รอการอนุมัติสลิปก่อนจัดส่ง
            </button>
          )
        ) : isReadyPickup ? (
          <button
            type="button"
            disabled={isSubmitting}
            onClick={onMarkPickedUp}
            className="box-border flex flex-row justify-center items-center px-[16px] py-2.5 min-h-[46px] w-full rounded-[10px] bg-burgundy hover:bg-burgundy-hover active:bg-burgundy-deep text-white font-sans font-semibold text-[14px] leading-[22px] text-center border-0 cursor-pointer transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {isSubmitting ? "กำลังบันทึก..." : "✓ เปลี่ยนสถานะเป็น · รับเสื้อแล้ว"}
          </button>
        ) : isPickedUp ? (
          <button
            type="button"
            disabled={isSubmitting}
            onClick={onCancelPickup}
            className="box-border flex flex-row justify-center items-center px-[16px] py-2.5 min-h-[46px] w-full rounded-[10px] bg-white border-[1.5px] border-[#B42318] hover:bg-[#FCE8E6]/40 active:bg-[#FCE8E6] text-[#B42318] font-sans font-semibold text-[14px] leading-[22px] text-center cursor-pointer transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {isSubmitting ? "กำลังบันทึก..." : "↺ ยกเลิกการรับเสื้อ (คืนสถานะพร้อมรับเสื้อ)"}
          </button>
        ) : (
          <button
            type="button"
            disabled
            className="box-border flex flex-row justify-center items-center px-[16px] py-2.5 min-h-[46px] w-full rounded-[10px] bg-surface-sunken text-ink-faint font-sans font-semibold text-[14px] leading-[22px] text-center border-0 cursor-not-allowed"
          >
            รอการอนุมัติสลิปก่อนส่งมอบ
          </button>
        )}

        <button
          type="button"
          onClick={onViewSlip}
          className="box-border flex flex-row justify-center items-center px-[16px] py-2 min-h-[42px] w-full rounded-[10px] bg-white border-[1.5px] border-burgundy hover:bg-burgundy/5 text-burgundy font-sans font-semibold text-[13px] leading-[20px] text-center cursor-pointer transition-colors"
        >
          ดูหลักฐานการชำระเงิน
        </button>
      </div>
    </aside>
  );
}

export { PickupDetail };

