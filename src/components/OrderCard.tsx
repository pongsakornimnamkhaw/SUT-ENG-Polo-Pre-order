"use client";

import React from "react";
import Image from "next/image";
import { useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import Status, { StatusType } from "@/components/Status";
import { UNIT_PRICE } from "@/lib/pricing";

export interface OderCardProps {
  /**
   * หมายเลขคำสั่งซื้อ (Order Number)
   * Figma: Kanit 600 SemiBold, 18px, Line-height: 27px, Color: #1E1A1B
   * @default "ENG-000123"
   */
  orderNumber?: React.ReactNode;

  /**
   * สถานะคำสั่งซื้อ (Status Badge)
   * รองรับ: "Pending" | "Verified" | "Rejected" หรือคำภาษาไทย
   * @default "Pending"
   */
  status?: StatusType;

  /**
   * ข้อความป้ายสถานะแบบกำหนดเอง (หากต้องการแทนที่ค่าเริ่มต้นของ status)
   * Figma: IBM Plex Sans Thai 600 SemiBold, 13px, Line-height: 21px
   */
  statusLabel?: React.ReactNode;

  /**
   * โหนดสถานะแบบกำหนดเองทั้งหมด (Custom Status Badge Element)
   */
  customStatus?: React.ReactNode;

  /**
   * เหตุผลที่แอดมินปฏิเสธสลิป (แสดงเมื่อมีค่า)
   */
  rejectionReason?: string | null;

  /**
   * รายละเอียดสินค้า / ไซซ์และจำนวน
   * Figma: IBM Plex Sans Thai 400 Regular, 15px, Line-height: 25px, Color: #1E1A1B
   * @default "เสื้อโปโลสำนักวิชาฯ · ไซซ์ M × 1"
   */
  itemDescription?: React.ReactNode;

  /**
   * หรือกำหนดชื่อสินค้า, ไซซ์ และจำนวนแยกกัน (จะนำมาประกอบเป็น itemDescription อัตโนมัติหากไม่ได้ระบุ itemDescription)
   */
  itemName?: string;
  size?: string;
  quantity?: number;

  /**
   * วันที่และเวลาที่สั่งซื้อ
   * Figma: IBM Plex Sans Thai 400 Regular, 14px, Line-height: 23px, Color: #8E8688
   * @default "สั่งเมื่อ 07 พ.ย. 2569 · 14:35"
   */
  orderDate?: React.ReactNode;

  /**
   * ราคาสินค้า (ตัวเลขหรือข้อความ)
   * Figma: Kanit 600 SemiBold, 24px, Line-height: 36px, Color: #1E1A1B
   * @default UNIT_PRICE (จาก src/lib/pricing.ts)
   */
  price?: string | number;

  /**
   * สกุลเงิน / หน่วยราคา
   * Figma: IBM Plex Sans Thai 400 Regular, 14px, Line-height: 23px, Color: #625B5D
   * @default "บาท"
   */
  currency?: React.ReactNode;

  /**
   * รูปภาพเสื้อ (URL หรือ Path)
   */
  imageSrc?: string;

  /**
   * Alternative text สำหรับรูปภาพ
   */
  imageAlt?: string;

  /**
   * Element รูปภาพแบบกำหนดเอง (แทนที่ภาพและ SVG เริ่มต้น)
   */
  customImage?: React.ReactNode;

  /**
   * ข้อความบนปุ่ม Action
   * Figma: IBM Plex Sans Thai 600 SemiBold, 16px, Line-height: 26px, Color: #800020
   * @default "ดู"
   */
  actionLabel?: React.ReactNode;

  /**
   * ไอคอนนำหน้าข้อความปุ่ม Action
   */
  actionIcon?: React.ReactNode;

  /**
   * ไอคอนต่อท้ายข้อความปุ่ม Action
   */
  actionRightIcon?: React.ReactNode;

  /**
   * ลิงก์สำหรับปุ่ม Action (หากระบุจะเรนเดอร์เป็น <Link>)
   */
  actionHref?: string;

  /**
   * Callback เมื่อกดปุ่ม Action
   */
  onActionClick?: (e: React.MouseEvent<HTMLButtonElement | HTMLAnchorElement>) => void;

  /**
   * Element ปุ่ม Action แบบกำหนดเองทั้งหมด
   */
  customAction?: React.ReactNode;

  /**
   * สถานะปิดการใช้งานปุ่ม Action
   */
  actionDisabled?: boolean;

  /**
   * ลิงก์เมื่อคลิกที่ตัวการ์ดทั้งใบ
   */
  href?: string;

  /**
   * Callback เมื่อคลิกที่ตัวการ์ดทั้งใบ
   */
  onClick?: (e: React.MouseEvent<HTMLDivElement>) => void;

  /**
   * คลาส CSS เพิ่มเติมสำหรับ Container การ์ด
   */
  className?: string;
}

/**
 * Default Polo Shirt Vector Icon for 72x90px container
 */
function DefaultShirtPhotoIcon() {
  return (
    <div className="relative w-full h-full flex flex-col items-center justify-center bg-burgundy-tint text-burgundy">
      <svg
        width="34"
        height="34"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
        className="opacity-90"
      >
        <path d="M20.38 3.46 16 2a4 4 0 0 1-8 0L3.62 3.46a2 2 0 0 0-1.34 2.23l.58 3.47a1 1 0 0 0 .99.84H6v10c0 1.1.9 2 2 2h8a2 2 0 0 0 2-2V10h2.15a1 1 0 0 0 .99-.84l.58-3.47a2 2 0 0 0-1.34-2.23z" />
        <path d="M12 2v6" />
        <path d="M9 7.5l3 2.5 3-2.5" />
      </svg>
      {/* Figma Hint: font IBM Plex Sans Thai 500, 15px, line-height 25px, color: #800020 (hidden visually per design) */}
      <span className="sr-only">Shirt Photo</span>
    </div>
  );
}

/**
 * OderCard Component
 * ออกแบบตามโครงสร้าง CSS และ Design Token จาก Figma อย่างแม่นยำ:
 * - Outer Frame: Padding 20px 24px 20px 20px, Gap 16px, Max-Width 808px, Min-Height 145px, BG #FFFFFF, Border 1px #E6DDDA, Radius 16px
 * - Content Frame: Flex Row, Gap 20px, Height 103px
 * - Shirt Photo: Width 72px, Height 90px, BG #FFFFFF / Photo #F7E9EC, Radius 16px
 * - Middle Info: Flex Column, Gap 6px
 *   - Order No: Kanit 600, 18px, Line-height 27px, #1E1A1B
 *   - Status Badge: Height 31px, Padding 5px 12px, Gap 6px, Radius 999px, BG #FFF2D9, Dot 8x8px #9A5B00, Label #9A5B00
 *   - Item Description: IBM Plex Sans Thai 400, 15px, Line-height 25px, #1E1A1B
 *   - Order Date: IBM Plex Sans Thai 400, 14px, Line-height 23px, #8E8688
 * - Right Action Frame: Gap 10px, Align-items flex-end
 *   - Price: Kanit 600, 24px, Line-height 36px, #1E1A1B + Currency: IBM Plex Sans Thai 400, 14px, #625B5D
 *   - Action Button: Width 99px, Height 57px, Padding 14px 28px, Gap 8px, Border 1.5px #800020, Radius 12px, Text 16px #800020
 */
export default function OderCard({
  orderNumber = "ENG-000123",
  status = "Pending",
  statusLabel,
  customStatus,
  rejectionReason,
  itemDescription,
  itemName,
  size,
  quantity,
  orderDate,
  price = UNIT_PRICE,
  currency: currencyProp,
  imageSrc,
  imageAlt: imageAltProp,
  customImage,
  actionLabel: actionLabelProp,
  actionIcon,
  actionRightIcon,
  actionHref,
  onActionClick,
  customAction,
  actionDisabled = false,
  href,
  onClick,
  className = "",
}: OderCardProps) {
  const t = useTranslations("OrderCard");
  const tOrders = useTranslations("OrdersPage");
  const tPolo = useTranslations("Polo");
  const currency = currencyProp ?? tOrders("currency");
  const imageAlt = imageAltProp ?? t("imageAlt");
  const actionLabel = actionLabelProp ?? t("view");
  // สร้างข้อความสรุปสินค้าอัตโนมัติหากไม่มี itemDescription
  const resolvedItemDescription =
    itemDescription ??
    (itemName || size || quantity
      ? tOrders("itemDescription", {
          item: itemName ?? tPolo("name"),
          size: size ?? "-",
          quantity: quantity ?? 1,
        })
      : t("noDescription"));

  // Render Action Button
  const renderActionButton = () => {
    if (customAction) return customAction;

    const buttonContent = (
      <>
        {actionIcon && <span className="shrink-0">{actionIcon}</span>}
        <span className="font-heading font-semibold text-[15px] leading-[24px] text-burgundy whitespace-nowrap">
          {actionLabel}
        </span>
        {actionRightIcon && <span className="shrink-0">{actionRightIcon}</span>}
      </>
    );

    const buttonClasses =
      "box-border flex flex-row justify-center items-center px-[16px] gap-[6px] min-w-[99px] h-[42px] bg-white border-[1.5px] border-burgundy rounded-[10px] hover:bg-burgundy-tint active:bg-burgundy/10 transition-colors select-none shrink-0 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed";

    if (actionHref) {
      return (
        <Link
          href={actionHref}
          onClick={(e) => {
            e.stopPropagation();
            onActionClick?.(e);
          }}
          className={buttonClasses}
        >
          {buttonContent}
        </Link>
      );
    }

    return (
      <button
        type="button"
        disabled={actionDisabled}
        onClick={(e) => {
          e.stopPropagation();
          onActionClick?.(e);
        }}
        className={buttonClasses}
      >
        {buttonContent}
      </button>
    );
  };

  const cardContent = (
    <div
      onClick={onClick}
      className={`box-border flex flex-col items-start pt-[20px] pr-[24px] pb-[20px] pl-[20px] gap-[16px] w-full min-h-[145px] bg-white border border-line rounded-[16px] transition-[box-shadow,border-color] duration-200 ${
        onClick || href ? "cursor-pointer hover:shadow-card-hover hover:border-burgundy/40" : ""
      } ${className}`}
    >
      {/* Content Frame (Figma: Auto layout row, gap 20px, height 103px, align-self: stretch) */}
      {/* มือถือ: รูป + ข้อมูลอยู่แถวเดียวกัน ราคา/ปุ่มขึ้นแถวใหม่ด้านล่าง (flex-wrap) / จอ sm ขึ้นไป: ทั้งหมดอยู่แถวเดียว */}
      <div className="flex flex-row flex-wrap sm:flex-nowrap items-center p-0 gap-x-4 gap-y-3 sm:gap-[20px] w-full sm:min-h-[103px] self-stretch">
        {/* Shirt Photo Frame (Figma: width 72px, height 90px, bg #FFFFFF / photo #F7E9EC, radius 16px) — มือถือเล็กลงนิดหน่อย */}
        <div className="relative w-[60px] h-[75px] sm:w-[72px] sm:h-[90px] bg-white rounded-[12px] sm:rounded-[16px] overflow-hidden shrink-0 flex items-center justify-center border border-[#F0E6E8]">
          {customImage ? (
            customImage
          ) : imageSrc ? (
            <Image
              src={imageSrc}
              alt={imageAlt}
              fill
              sizes="72px"
              className="object-cover object-center"
            />
          ) : (
            <DefaultShirtPhotoIcon />
          )}
        </div>

        {/* Middle Info Frame (Figma: Auto layout col, gap 6px, flex-grow: 1, min-width: 0) */}
        <div className="flex flex-col items-start p-0 gap-[2px] sm:gap-[6px] flex-1 min-w-0 self-center">
          {/* Header Row: Order Number + Status Badge (Figma: gap 12px, height 31px) */}
          <div className="flex flex-row items-center p-0 gap-x-[8px] gap-y-1 sm:gap-[12px] flex-wrap">
            {/* Order Number (Figma: Kanit 600, 18px, line-height 27px, color #1E1A1B) */}
            <span className="font-heading font-bold text-[18px] leading-[27px] text-ink">
              {orderNumber}
            </span>

            {/* Status Badge */}
            {customStatus ? (
              customStatus
            ) : (
              <Status status={status} label={statusLabel} />
            )}
          </div>

          {/* Item Description (Figma: IBM Plex Sans Thai 400, 15px, line-height 25px, color #1E1A1B) */}
          <p className="font-sans font-normal text-[14px] sm:text-[15px] leading-[23px] sm:leading-[25px] text-ink truncate max-w-full">
            {resolvedItemDescription}
          </p>

          {/* Order Timestamp (Figma: IBM Plex Sans Thai 400, 14px, line-height 23px, color #8E8688) */}
          <span className="font-sans font-normal text-[13px] sm:text-[14px] leading-[21px] sm:leading-[23px] text-ink-faint">
            {orderDate}
          </span>
        </div>

        {/* Right Frame: Price + Action Button (Figma: Auto layout col, align-items flex-end, gap 10px, width 99px, height 103px) */}
        <div className="flex flex-row sm:flex-col items-center sm:items-end justify-between sm:justify-center p-0 gap-[10px] w-full sm:w-[99px] shrink-0 self-stretch sm:self-center pt-3 sm:pt-0 border-t sm:border-t-0 border-line/60">
          {/* Price Frame (Figma: Auto layout row, items-baseline, gap 6px) */}
          <div className="flex flex-row items-baseline p-0 gap-[6px]">
            {/* Price Number (Figma: Kanit 600, 24px, line-height 36px, color #1E1A1B) */}
            <span className="font-heading font-bold text-[24px] leading-[36px] text-burgundy">
              {price}
            </span>
            {/* Currency Unit (Figma: IBM Plex Sans Thai 400, 14px, line-height 23px, color #625B5D) */}
            <span className="font-sans font-normal text-[14px] leading-[23px] text-ink-soft">
              {currency}
            </span>
          </div>

          {/* Action Button (Figma: 99x57px, padding 14px 28px, gap 8px, border 1.5px #800020, radius 12px) */}
          {renderActionButton()}
        </div>
      </div>

      {/* เหตุผลที่แอดมินปฏิเสธสลิป */}
      {rejectionReason && (
        <div className="box-border flex items-start gap-2 w-full rounded-[10px] bg-[#FCE8E6] border border-[#F5C2C0] px-3 py-2 text-[13px] leading-[20px] text-[#B42318]">
          <span className="shrink-0 mt-[2px]">
            <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" className="size-4" aria-hidden="true"><circle cx="10" cy="10" r="7.5" /><path d="M10 9v4.5M10 6.5v.01" /></svg>
          </span>
          <p className="m-0 min-w-0 break-words whitespace-pre-wrap">
            <span className="font-semibold">{t("rejectionReasonLabel")} </span>
            {rejectionReason}
          </p>
        </div>
      )}
    </div>
  );

  if (href) {
    return (
      <Link href={href} className="block w-full text-inherit no-underline">
        {cardContent}
      </Link>
    );
  }

  return cardContent;
}