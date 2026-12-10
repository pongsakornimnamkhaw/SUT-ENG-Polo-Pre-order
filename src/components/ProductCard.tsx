"use client";

import React from "react";
import Image from "next/image";
import { useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import Button from "@/components/Button";
import { UNIT_PRICE } from "@/lib/pricing";

export interface ProductCardProps {
  /** Image URL or path */
  imageSrc?: string;
  /** Image alternative text */
  imageAlt?: string;
  /** Custom image or photo element */
  customImage?: React.ReactNode;

  /** Product title / name (e.g. "เสื้อโปโลวิศวกรรมศาสตร์ 2569") */
  title?: string;
  subtitle?: string;
  description?: string;

  /** Current price (e.g. 350 or "350 บาท") */
  price?: string | number;
  originalPrice?: string | number;

  /** Status badge / tag text (e.g. "เปิดรับจอง", "Pre-Order", "ยอดนิยม") */
  badgeText?: string;
  customBadge?: React.ReactNode;

  /** Action button label */
  actionLabel?: string;
  actionVariant?: "Primary" | "Secondary" | "Ghost";
  onActionClick?: () => void;
  /** Link href when action button is clicked (e.g. "/order/size") */
  actionHref?: string;
  customAction?: React.ReactNode;
  /** ไม่แสดงปุ่ม (ใช้เมื่อมีปุ่มเดียวกันอยู่ใกล้ ๆ แล้ว เช่น ในส่วน Hero ของหน้าแรก) */
  hideAction?: boolean;

  /** Link URL when whole card is clicked */
  href?: string;
  onClick?: () => void;

  className?: string;
}

export default function ProductCard({
  imageSrc,
  imageAlt = "SUT Engineering Polo Shirt",
  customImage,
  title: titleProp,
  subtitle = "SUT Engineering Polo Shirt",
  description,
  price = UNIT_PRICE,
  originalPrice,
  badgeText = "Pre-Order",
  customBadge,
  actionLabel: actionLabelProp,
  actionVariant = "Primary",
  onActionClick,
  actionHref,
  customAction,
  hideAction = false,
  href,
  onClick,
  className = "",
}: ProductCardProps) {
  const t = useTranslations("ProductCard");
  const title = titleProp ?? t("defaultTitle");
  const actionLabel = actionLabelProp ?? t("defaultAction");
  const cardContent = (
    <div
      onClick={onClick}
      className={`group flex flex-col w-[300px] rounded-[20px] bg-white border border-line overflow-hidden shadow-card hover:shadow-card-hover transition-shadow duration-300 ${
        onClick || href ? "cursor-pointer" : ""
      } ${className}`}
    >
      {/* Photo Container (Width: 300px, Height: 380px, BG: #F7E9EC) */}
      <div className="relative w-[300px] h-[380px] bg-burgundy-tint flex items-center justify-center overflow-hidden shrink-0">
        {customImage ? (
          customImage
        ) : imageSrc ? (
          <Image
            src={imageSrc}
            alt={imageAlt}
            width={300}
            height={380}
            className="w-full h-full object-cover object-center group-hover:scale-105 transition-transform duration-300"
          />
        ) : (
          <div className="flex flex-col items-center justify-center gap-3 text-burgundy/60 p-6">
            <svg
              className="w-24 h-24 stroke-current"
              viewBox="0 0 24 24"
              fill="none"
              strokeWidth="1.2"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <path d="M20.38 3.46 16 2a4 4 0 0 1-8 0L3.62 3.46a2 2 0 0 0-1.34 2.23l.58 3.47a1 1 0 0 0 .99.84H6v10c0 1.1.9 2 2 2h8a2 2 0 0 0 2-2V10h2.15a1 1 0 0 0 .99-.84l.58-3.47a2 2 0 0 0-1.34-2.23z" />
              <path d="M12 2v8" />
              <path d="M9 10h6" />
            </svg>
            <span className="font-sans text-xs font-medium text-burgundy/75">
              300 × 380 px
            </span>
          </div>
        )}

        {/* Badge (Top-Left overlay) */}
        {(customBadge || badgeText) && (
          <div className="absolute top-3 left-3">
            {customBadge ? (
              customBadge
            ) : (
              <span className="inline-flex items-center px-3 py-1 rounded-full font-heading text-[12px] font-semibold tracking-wide bg-white/95 text-burgundy shadow-sm">
                {badgeText}
              </span>
            )}
          </div>
        )}
      </div>

      {/* Content Section */}
      <div className="flex flex-col px-5 pt-4 pb-5 gap-3 flex-1 justify-between bg-white">
        <div className="flex flex-col gap-1">
          {/* Subtitle / Category */}
          {subtitle && (
            <p className="font-sans text-[12px] text-ink-faint line-clamp-1">
              {subtitle}
            </p>
          )}

          {/* Title */}
          <h3 className="font-heading font-bold text-[18px] text-ink leading-snug line-clamp-2">
            {title}
          </h3>

          {/* Description */}
          {description && (
            <p className="font-sans text-sm text-muted line-clamp-2 mt-1">
              {description}
            </p>
          )}
        </div>

        {/* Footer: Price & Action */}
        <div className="flex items-end justify-between pt-3 border-t border-dashed border-line-strong mt-1">
          <div className="flex flex-col">
            <span className="text-[12px] text-ink-faint">{t("priceLabel")}</span>
            <div className="flex items-baseline gap-1.5">
              <span className="font-heading font-bold text-[26px] leading-none text-burgundy">
                ฿{price}
              </span>
              {originalPrice && (
                <span className="font-sans text-xs text-muted line-through">
                  ฿{originalPrice}
                </span>
              )}
            </div>
          </div>

          {/* Action Button */}
          {hideAction ? null : customAction ? (
            customAction
          ) : actionHref ? (
            <Link
              href={actionHref}
              onClick={(e) => e.stopPropagation()}
              className="inline-flex items-center justify-center bg-burgundy text-white hover:bg-burgundy-hover active:bg-burgundy-deep px-4 py-2 text-sm font-semibold rounded-[10px] transition-colors"
            >
              {actionLabel}
            </Link>
          ) : (
            <Button
              variant={actionVariant}
              label={actionLabel}
              onClick={(e) => {
                e.stopPropagation();
                onActionClick?.();
              }}
              className="!px-4 !py-2 !text-sm !rounded-[10px]"
            />
          )}
        </div>
      </div>
    </div>
  );

  if (href) {
    return (
      <Link href={href} className="inline-block no-underline">
        {cardContent}
      </Link>
    );
  }

  return cardContent;
}