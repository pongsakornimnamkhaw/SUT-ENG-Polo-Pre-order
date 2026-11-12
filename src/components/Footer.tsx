import React from "react";
import Image from "next/image";
import { useTranslations } from "next-intl";

export interface FooterProps {
  logoSrc?: string;
  logoAlt?: string;
  customLogo?: React.ReactNode;

  /** Organization / Faculty title (Default: "สำนักวิชาวิศวกรรมศาสตร์") */
  title?: string;
  /** University / Subtitle (Default: "มหาวิทยาลัยเทคโนโลยีสุรนารี") */
  subtitle?: string;

  /** Physical address string (Default: "111 ถ.มหาวิทยาลัย ต.สุรนารี อ.เมือง จ.นครราชสีมา 30000") */
  address?: string;
  /** Contact channels (Default: "โทร 0xx-xxx-xxxx · LINE @xxxxxx (ใส่ข้อมูลจริง)") */
  contactInfo?: string;
  /** Copyright statement (Default: "© 2569 Institute of Engineering, SUT") */
  copyright?: string;

  /** Additional CSS classes for the footer container */
  className?: string;
}

export default function Footer({
  logoSrc = "/ENGi Logo-Official.png",
  logoAlt = "Engineering Gear Logo",
  customLogo,
  title,
  subtitle,
  address,
  contactInfo,
  copyright,
  className = "", }: FooterProps) {
  // ข้อความเริ่มต้นมาจาก messages/th.json หรือ en.json ตามภาษาปัจจุบัน
  const t = useTranslations("Footer");
  return (
    <footer
      className={`w-full bg-[#5A0017] px-6 sm:px-10 lg:px-[60px] xl:px-[120px] py-8 sm:py-10 lg:py-[48px] flex flex-col md:flex-row items-start md:items-center justify-between gap-6 md:gap-8 ${className}`}
    >
      {/* 1. Left Section: Logo & Faculty Name (Spacing: 16px) */}
      <div className="flex items-center gap-[14px] sm:gap-[16px]">
        {/* 1.1 Gear Logo Container (Mobile: 52x52px, Tablet/Desktop: 60x60px, Radius: 999px, BG: #FFFFFF) */}
        <div className="w-[52px] h-[52px] sm:w-[60px] sm:h-[60px] rounded-full bg-white flex items-center justify-center shrink-0 overflow-hidden">
          {customLogo ? (
            customLogo
          ) : logoSrc ? (
            <Image
              src={logoSrc}
              alt={logoAlt}
              width={48}
              height={48}
              className="w-[40px] h-[40px] sm:w-[48px] sm:h-[48px] object-contain"
            />
          ) : (
            /* Fallback Gear Icon (48x48px) */
            <svg
              width="48"
              height="48"
              viewBox="0 0 48 48"
              fill="none"
              xmlns="http://www.w3.org/2000/svg"
              className="w-[40px] h-[40px] sm:w-[48px] sm:h-[48px] text-[#5A0017]"
              aria-hidden="true"
            >
              <path
                fillRule="evenodd"
                clipRule="evenodd"
                d="M21.5 6.5C21.5 5.67157 22.1716 5 23 5H25C25.8284 5 26.5 5.67157 26.5 6.5V9.12328C27.9351 9.47953 29.2885 10.0768 30.514 10.8756L32.4419 9.04945C33.0487 8.4746 34.008 8.49842 34.5855 9.10275L35.9997 10.5824C36.5772 11.1867 36.5534 12.146 35.9466 12.7208L34.1203 14.4509C34.9191 15.6764 35.5163 17.0298 35.8726 18.4649H38.5C39.3284 18.4649 40 19.1365 40 19.9649V21.9649C40 22.7933 39.3284 23.4649 38.5 23.4649H35.8726C35.5163 24.9 34.9191 26.2534 34.1203 27.4789L35.9466 29.209C36.5534 29.7839 36.5772 30.7431 35.9997 31.3475L34.5855 32.8271C34.008 33.4314 33.0487 33.4552 32.4419 32.8804L30.514 31.0542C29.2885 31.853 27.9351 32.4503 26.5 32.8066V35.5C26.5 36.3284 25.8284 37 25 37H23C22.1716 37 21.5 36.3284 21.5 35.5V32.8066C20.0649 32.4503 18.7115 31.853 17.486 31.0542L15.5581 32.8804C14.9513 33.4552 13.992 33.4314 13.4145 32.8271L12.0003 31.3475C11.4228 30.7431 11.4466 29.7839 12.0534 29.209L13.8797 27.4789C13.0809 26.2534 12.4837 24.9 12.1274 23.4649H9.5C8.67157 23.4649 8 22.7933 8 21.9649V19.9649C8 19.1365 8.67157 18.4649 9.5 18.4649H12.1274C12.4837 17.0298 13.0809 15.6764 13.8797 14.4509L12.0534 12.7208C11.4466 12.146 11.4228 11.1867 12.0003 10.5824L13.4145 9.10275C13.992 8.49842 14.9513 8.4746 15.5581 9.04945L17.486 10.8756C18.7115 10.0768 20.0649 9.47953 21.5 9.12328V6.5ZM24 26C27.3137 26 30 23.3137 30 20C30 16.6863 27.3137 14 24 14C20.6863 14 18 16.6863 18 20C18 23.3137 20.6863 26 24 26Z"
                fill="currentColor"
              />
            </svg>
          )}
        </div>

        {/* 1.2 Title & Subtitle (Spacing: 4px) */}
        <div className="flex flex-col gap-[4px]">
          {/* Title: 16px-18px SemiBold, Kanit, #FFFFFF */}
          <h2 className="font-heading font-semibold text-[16px] sm:text-[18px] leading-[24px] sm:leading-[26.91px] text-white">
            {title ?? t("title")}
          </h2>
          {/* Subtitle: 13px-14px Regular, IBM Plex Sans Thai, #FFFFFF */}
          <p className="font-sans font-normal text-[13px] sm:text-[14px] leading-[21px] sm:leading-[23.1px] text-white">
            {subtitle ?? t("subtitle")}
          </p>
        </div>
      </div>

      {/* 2. Right Section: Contact & Copyright (Spacing: 6px) */}
      <div className="flex flex-col gap-[6px] w-full md:w-auto">
        {/* Address: 13px-14px Regular, #FFFFFF (opacity: 0.85) */}
        <p className="font-sans font-normal text-[13px] sm:text-[14px] leading-[21px] sm:leading-[23.1px] text-white/85 break-words">
          {address ?? t("address")}
        </p>
        {/* Contact Info: 13px-14px Regular, #FFFFFF (opacity: 0.85) */}
        <p className="font-sans font-normal text-[13px] sm:text-[14px] leading-[21px] sm:leading-[23.1px] text-white/85 break-words">
          {contactInfo ?? t("contact")}
        </p>
        {/* Copyright: 13px-14px Regular, #FFFFFF (opacity: 0.85) */}
        <p className="font-sans font-normal text-[13px] sm:text-[14px] leading-[21px] sm:leading-[23.1px] text-white/85">
          {copyright ?? t("copyright")}
        </p>
      </div>
    </footer>
  );
}

