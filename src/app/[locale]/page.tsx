"use client";

// หน้าแรก / Home
import { useState } from "react";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import ProductCard from "@/components/ProductCard";
import Button from "@/components/Button";
import StepCard from "@/components/StepCard";

import Link from "next/link";

const SIZE_CHART = [
  { size: "S", chest: "36", length: "26" },
  { size: "M", chest: "38", length: "27" },
  { size: "L", chest: "40", length: "28" },
  { size: "XL", chest: "42", length: "29" },
  { size: "2XL", chest: "44", length: "30" },
  { size: "3XL", chest: "46", length: "31" },
];

const FAQ_ITEMS = [
  {
    question: "ต้องชำระเงินภายในกี่วัน?",
    answer: "ระบุเงื่อนไขการชำระเงินที่นี่ เช่น ภายใน 24 ชั่วโมงหลังสั่งจอง",
  },
  {
    question: "รับเสื้อได้ที่ไหน และเมื่อไร?",
    answer: "สามารถติดต่อรับเสื้อได้ที่สำนักวิชาวิศวกรรมศาสตร์ มทส. ตามวันและเวลาที่จะประกาศแจ้งผ่านระบบหรืออีเมล",
  },
  {
    question: "เปลี่ยนไซซ์หลังสั่งจองได้ไหม?",
    answer: "หากยืนยันการสั่งจองและชำระเงินแล้ว จะไม่สามารถเปลี่ยนไซซ์ได้ เนื่องจากเป็นคำสั่งผลิตแบบ Pre-Order ตามยอดจอง",
  },
  {
    question: "อัปโหลดสลิปผิด ต้องทำอย่างไร?",
    answer: "สามารถเข้าสู่ระบบไปที่เมนู 'คำสั่งซื้อของฉัน' เพื่ออัปโหลดสลิปใหม่ หรือติดต่อเจ้าหน้าที่ผ่านช่องทางติดต่อด้านล่าง",
  },
];

export default function HomePage() {
  const [openFaqIndex, setOpenFaqIndex] = useState<number | null>(0);

  const toggleFaq = (index: number) => {
    setOpenFaqIndex((prev) => (prev === index ? null : index));
  };

  return (
    <div className="flex min-h-screen flex-col bg-page">
      <Header />
      <main className="flex-1 flex flex-col">
        {/* Section 1: Hero Section */}
        <section className="w-full bg-burgundy flex justify-center">
          <div className="w-full max-w-[1440px] px-6 sm:px-10 lg:px-[120px] py-12 lg:py-[72px]">
            <div className="w-full flex flex-col-reverse lg:flex-row items-center justify-between gap-12 lg:gap-16">
              <div className="flex flex-col gap-6 max-w-xl text-left">
                {/* Status Badge */}
                <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full text-xs font-semibold bg-white/10 text-white border border-white/20 w-fit">
                  <span className="w-2 h-2 rounded-full bg-[#F26522] animate-pulse" />
                  <span>เปิดรับจองแล้ววันนี้ - วัน xx เดือน xx (Pre-Order)</span>
                </div>

                <h1 className="font-heading text-3xl sm:text-4xl lg:text-[44px] font-bold text-white leading-tight flex flex-col gap-1">
                  <span>เสื้อโปโล</span>
                  <span>สำนักวิศวกรรมศาสตร์</span>
                </h1>

                <p className="font-sans text-base sm:text-lg text-white/85 leading-relaxed flex flex-col">
                  <span>เสื้อประจำสำนักวิชาวิศวกรรมศาสตร์ มหาวิทยาลัยเทคโนโลยีสุรนารี</span>
                  <span>สั่งจองเสื้อโปโลประจำสำนักวิชาฯ เสื้อโปโลสีเลือดหมู ขลิบปกสีขาว ปักโลโก้สำนักวิชาวิศวกรรมศาสตร์ มทส. ที่อกซ้าย สั่งจองออนไลน์ได้ทันที</span>
                </p>

                <div className="flex flex-wrap items-center gap-[16px] pt-2">
                  <Link href="/order/size">
                    <Button
                      variant="Secondary"
                      label="สั่งจองเลย"
                      className="!px-[28px] !py-[14px] !bg-white !text-[#800020] hover:!bg-white/90"
                    />
                  </Link>
                  <Link href="/orders">
                    <Button
                      variant="Ghost"
                      label="ตารางไซส์"
                      className="!px-[28px] !py-[14px] !text-white !border-white !border-[1.5px] hover:!bg-white/10"
                    />
                  </Link>
                </div>
              </div>

              {/* Product Card */}
              <div className="flex justify-center lg:justify-end w-full lg:w-auto shrink-0">
                <ProductCard
                  title="เสื้อโปโลวิศวกรรมศาสตร์ 2569"
                  subtitle="รุ่นที่ 34 (B69) · Classic Polo"
                  price="350"
                  badgeText="Pre-Order"
                  actionHref="/order/size"
                  actionLabel="สั่งจองเลย"
                  className="shadow-xl"
                />
              </div>
            </div>
          </div>
        </section>

        {/* Section 2: ขั้นตอนการสั่งจอง */}
        <section className="w-full bg-white flex justify-center">
          <div className="w-full max-w-[1440px] px-6 sm:px-10 lg:px-[120px] py-12 lg:py-[72px]">
            <div className="flex flex-col items-start gap-[8px] space-y-3">
              <span className="font-sans font-semibold text-[22px] leading-[21px] tracking-[0.1em] text-[#F26522]">
                How it works
              </span>
              <h1 className="font-heading text-3xl sm:text-4xl lg:text-[44px] font-bold text-muted leading-tight flex flex-col gap-1">
                <span>ขั้นตอนการสั่งจอง</span>
              </h1>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 lg:gap-8 pt-6 lg:pt-12">
              <StepCard
                stepNumber={1}
                title="เลือกไซซ์"
                description="เลือกขนาดและจำนวนเสื้อที่ต้องการ"
              />
              <StepCard
                stepNumber={2}
                icon={
                  <svg
                    xmlns="http://www.w3.org/2000/svg"
                    viewBox="0 0 24 24"
                    fill="currentColor"
                    className="w-[34px] h-[34px] text-[#800020]"
                    aria-hidden="true"
                  >
                    <path d="M13,21V19h2v2H13Zm-2-2V14h2v5H11Zm8-3V12h2v4H19Zm-2-4V10h2v2H17ZM5,14V12H7v2H5ZM3,12V10H5v2H3Zm9-7V3h2V5H12ZM4.5,7.5h3v-3h-3v3ZM3,9V3H9V9H3ZM4.5,19.5h3v-3h-3v3ZM3,21V15H9v6H3ZM16.5,7.5h3v-3h-3v3ZM15,9V3h6V9H15Zm2,12V18H15V16h4v3h2v2H17Zm-4-7V12h4v2H13ZM9,14V12H7V10h6v2H11v2H9Zm1-5V5h2V7h2V9H10ZM5.25,6.75V5.25h1.5v1.5H5.25Zm0,12v-1.5h1.5v1.5H5.25Zm12-12V5.25h1.5v1.5h-1.5Z" />
                  </svg>
                }
                title="สแกนจ่าย"
                description="สแกน QR Code พร้อมเพย์ตามยอดที่แสดง"
              />
              <StepCard
                stepNumber={3}
                icon={
                  <svg 
                    xmlns="http://www.w3.org/2000/svg" 
                    viewBox="0 0 24 24" height="24px" width="24px" 
                    fill="currentColor" 
                    className="w-[34px] h-[34px] text-[#800020]"
                    aria-hidden="true"
                  >
                    <path d="M11,16V7.85l-2.6,2.6L7,9l5-5l5,5l-1.4,1.45L13,7.85V16H11ZM6,20q-0.82,0-1.41-0.59T4,18V15H6v3H18V15h2v3q0,0.82-0.59,1.41T18,20H6Z"/>
                  </svg>
                }
                title="อัปโหลดสลิป"
                description="แนปหลักฐานการโอนเงินเพื่อยืนยันการสั่งจอง"
              />
              <StepCard
                stepNumber={4}
                icon={
                  <svg 
                    xmlns="http://www.w3.org/2000/svg" 
                    viewBox="0 0 24 24" 
                    height="24px" width="24px" 
                    fill="currentColor" 
                    className="w-[34px] h-[34px] text-[#800020]"
                    aria-hidden="true"
                  >
                    <path d="M11,19.43V12.58L5,9.1v6.85l6,3.48Zm2,0l6-3.48V9.1l-6,3.47v6.85Zm-2,2.3L4,17.7q-0.47-0.27-0.74-0.72Q3,16.52 3,15.98V8.02q0-0.55 0.26-1T4,6.3l7-4.03Q11.48,2 12,2q0.53,0 1,0.27L20,6.3q0.48,0.27 0.74,0.72t0.26,1v7.95q0,0.55-0.26,1T20,17.7l-7,4.03Q12.53,22 12,22t-1-0.27Zm5-13.2l1.93-1.1L12,4L10.05,5.13L16,8.52Zm-4,2.33l1.95-1.13L8.03,6.3L6.08,7.43L12,10.85Z"/>
                  </svg>
                }
                title="รับเสื้อ"
                description="ตรวจสอบสถานะและรอรับเสื้อตามวันนัดหมาย"
              />
            </div>
          </div>
        </section>

        {/* Section 3: เสื้อที่เปิดให้สั่งจอง */}
        <section className="w-full bg-white flex justify-center border-t border-[#E6DDDA]/60">
          <div className="w-full max-w-[1440px] px-6 sm:px-10 lg:px-[120px] pt-12 lg:pt-[72px] pb-6 lg:pb-8">
            <div className="flex flex-col items-start gap-[8px] space-y-3">
              <span className="font-sans font-semibold text-[22px] leading-[21px] tracking-[0.1em] text-[#F26522]">
                      Pre-order
              </span>
              <h1 className="font-heading text-3xl sm:text-4xl lg:text-[44px] font-bold text-muted leading-tight">
                <span>เสื้อที่เปิดให้สั่งจอง</span>
              </h1>
            </div>

            {/* Horizontal Product Showcase Card (1200x404px) */}
            <div className="box-border w-full max-w-[1200px] min-h-[404px] bg-white border border-[#E6DDDA] rounded-[16px] p-6 lg:p-[24px_40px_24px_24px] flex flex-col md:flex-row items-center gap-6 lg:gap-[40px] mt-8 lg:mt-12">
              {/* Left: Shirt Photo (280x354px) */}
              <div className="relative w-[280px] h-[354px] bg-[#F7E9EC] rounded-[16px] overflow-hidden flex items-center justify-center shrink-0">
                <div className="flex flex-col items-center justify-center gap-2 text-center text-[#800020] p-4">
                  <svg
                    width="48"
                    height="48"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    className="text-[#800020]"
                    aria-hidden="true"
                  >
                    <path d="M20.38 3.46 16 2a4 4 0 0 1-8 0L3.62 3.46a2 2 0 0 0-1.34 2.23l.58 3.47a1 1 0 0 0 .99.84H6v10c0 1.1.9 2 2 2h8a2 2 0 0 0 2-2V10h2.15a1 1 0 0 0 .99-.84l.58-3.47a2 2 0 0 0-1.34-2.23z" />
                    <path d="M12 2v8" />
                    <path d="M9 10h6" />
                  </svg>
                  <span className="font-sans font-medium text-[15px] leading-[25px]">
                    รูปภาพเสื้อโปโล
                    <br />
                    (280 × 354)
                  </span>
                </div>
              </div>

              {/* Right: Info & Action Section (width: 814px) */}
              <div className="flex flex-col items-start gap-[16px] flex-1 w-full">
                <div className="flex items-center px-[10px] py-[4px] bg-[#F7E9EC] rounded-[6px]">
                  <span className="font-sans font-semibold text-[13px] leading-[21px] text-[#800020]">
                    เปิดจอง
                  </span>
                </div>

                <h2 className="font-heading font-semibold text-[22px] sm:text-[26px] leading-[39px] text-[#1E1A1B]">
                  เสื้อโปโลสำนักวิชาวิศวกรรมศาสตร์ (สีเลือดหมู)
                </h2>

                <p className="font-sans font-normal text-[15px] sm:text-[16px] leading-[155%] text-[#625B5D]">
                  ปักโลโก้สำนักวิชาที่อกซ้าย ปักชื่อ Institute of Engineering, SUT ที่แขนเสื้อ ปกขลิบสีขาว
                </p>

                <div className="flex flex-wrap items-center gap-[8px]">
                  {["S", "M", "L", "XL", "2XL", "3XL"].map((size) => (
                    <div
                      key={size}
                      className="box-border flex items-center justify-center px-[12px] py-[6px] border border-[#E6DDDA] rounded-[8px] bg-white text-[#625B5D] font-sans font-medium text-[14px] leading-[23px]"
                    >
                      {size}
                    </div>
                  ))}
                </div>

                {/* 5. Price & Button Row */}
                <div className="w-full flex items-center justify-between pt-2">
                  <div className="flex items-baseline gap-[6px]">
                    <span className="font-heading font-semibold text-[34px] leading-[51px] text-[#800020]">
                      350
                    </span>
                    <span className="font-sans font-normal text-[16px] leading-[26px] text-[#625B5D]">
                      บาท
                    </span>
                  </div>

                  {/* Action Button */}
                  <Link href="/order/size">
                    <Button
                      variant="Primary"
                      label="สั่งจองเลย"
                      className="!px-[28px] !py-[14px] !h-[54px] !rounded-[12px]"
                    />
                  </Link>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Section 4: ตารางไซซ์ และ คำถามที่พบบ่อย (Size Chart & FAQ) */}
        <section className="w-full bg-white flex justify-center">
          <div className="w-full max-w-[1440px] px-6 sm:px-10 lg:px-[120px] pt-6 lg:pt-8 pb-12 lg:pb-[72px]">
            {/* Outer Container (1200px, Gap: 32px) */}
            <div className="box-border flex flex-col lg:flex-row items-start gap-[32px] w-full max-w-[1200px]">
              {/* Card 1: ตารางไซซ์ (Size Chart) (584x547px, Padding: 28px, Gap: 20px) */}
              <div className="box-border flex flex-col items-start p-[28px] gap-[20px] w-full lg:w-[584px] min-h-[547px] bg-white border border-[#E6DDDA] rounded-[16px]">
                {/* Header: SIZE CHART + Title */}
                <div className="flex flex-col items-start gap-[8px]">
                  <span className="font-sans font-semibold text-[13px] leading-[21px] tracking-[0.1em] text-[#F26522]">
                    SIZE CHART
                  </span>
                  <h2 className="font-heading font-semibold text-[32px] leading-[48px] text-[#1E1A1B]">
                    ตารางไซซ์
                  </h2>
                </div>

                {/* Table Frame (526x351px, Border: #E6DDDA, Radius: 12px) */}
                <div className="box-border flex flex-col items-start w-full border border-[#E6DDDA] rounded-[12px] overflow-hidden">
                  {/* Table Header Row (Height: 49px, BG: #F3EEEC, Padding: 12px 20px) */}
                  <div className="flex flex-row items-center w-full px-[20px] py-[12px] bg-[#F3EEEC]">
                    <span className="flex-1 font-sans font-semibold text-[15px] leading-[25px] text-[#625B5D] text-left">
                      ไซซ์
                    </span>
                    <span className="flex-1 font-sans font-semibold text-[15px] leading-[25px] text-[#625B5D] text-center">
                      รอบอก (นิ้ว)
                    </span>
                    <span className="flex-1 font-sans font-semibold text-[15px] leading-[25px] text-[#625B5D] text-center">
                      ความยาว (นิ้ว)
                    </span>
                  </div>

                  {/* 6 Table Rows (Height: 50px each, Padding: 12px 20px, Border-top: #E6DDDA) */}
                  {SIZE_CHART.map((row) => (
                    <div
                      key={row.size}
                      className="box-border flex flex-row items-center w-full px-[20px] py-[12px] bg-white border-t border-[#E6DDDA]"
                    >
                      <span className="flex-1 font-sans font-normal text-[15px] leading-[25px] text-[#1E1A1B] text-left">
                        {row.size}
                      </span>
                      <span className="flex-1 font-sans font-normal text-[15px] leading-[25px] text-[#1E1A1B] text-center">
                        {row.chest}
                      </span>
                      <span className="flex-1 font-sans font-normal text-[15px] leading-[25px] text-[#1E1A1B] text-center">
                        {row.length}
                      </span>
                    </div>
                  ))}
                </div>

                <p className="font-sans font-normal text-[13px] leading-[21px] text-[#8E8688]">
                  * ขนาดเป็นค่าตัวอย่าง โปรดแก้ไขตามข้อมูลจากโรงงานผลิต
                </p>
              </div>

              {/* Card 2: คำถามที่พบบ่อย (FAQ) (584x499px, Padding: 28px, Gap: 12px) */}
              <div className="box-border flex flex-col items-start p-[28px] gap-[12px] w-full lg:w-[584px] min-h-[499px] bg-white border border-[#E6DDDA] rounded-[16px]">
                {/* Header: FAQ + Title */}
                <div className="flex flex-col items-start gap-[8px]">
                  <span className="font-sans font-semibold text-[13px] leading-[21px] tracking-[0.1em] text-[#F26522]">
                    FAQ
                  </span>
                  <h2 className="font-heading font-semibold text-[32px] leading-[48px] text-[#1E1A1B]">
                    คำถามที่พบบ่อย
                  </h2>
                </div>

                {/* FAQ Items */}
                <div className="flex flex-col gap-[8px] w-full">
                  {FAQ_ITEMS.map((item, idx) => {
                    const isOpen = openFaqIndex === idx;
                    return (
                      <div
                        key={item.question}
                        onClick={() => toggleFaq(idx)}
                        className={`box-border flex flex-col items-start px-[20px] py-[16px] gap-[8px] w-full border border-[#E6DDDA] rounded-[12px] cursor-pointer transition-colors duration-200 ${
                          isOpen ? "bg-[#FAF7F5]" : "bg-white hover:bg-black/[0.01]"
                        }`}
                      >
                        {/* Question Row */}
                        <div className="flex flex-row justify-between items-center w-full">
                          <span className="font-sans font-semibold text-[16px] leading-[26px] text-[#1E1A1B]">
                            {item.question}
                          </span>
                          {isOpen ? (
                            /* icon/up */
                            <svg
                              width="20"
                              height="20"
                              viewBox="0 0 20 20"
                              fill="none"
                              xmlns="http://www.w3.org/2000/svg"
                              className="w-[20px] h-[20px] text-[#625B5D] shrink-0"
                              aria-hidden="true"
                            >
                              <path
                                d="M5 12.5L10 7.5L15 12.5"
                                stroke="currentColor"
                                strokeWidth="1.8"
                                strokeLinecap="round"
                                strokeLinejoin="round"
                              />
                            </svg>
                          ) : (
                            /* icon/down */
                            <svg
                              width="20"
                              height="20"
                              viewBox="0 0 20 20"
                              fill="none"
                              xmlns="http://www.w3.org/2000/svg"
                              className="w-[20px] h-[20px] text-[#625B5D] shrink-0"
                              aria-hidden="true"
                            >
                              <path
                                d="M5 7.5L10 12.5L15 7.5"
                                stroke="currentColor"
                                strokeWidth="1.8"
                                strokeLinecap="round"
                                strokeLinejoin="round"
                              />
                            </svg>
                          )}
                        </div>

                        {/* Answer Text (Expanded) */}
                        {isOpen && (
                          <p className="font-sans font-normal text-[15px] leading-[155%] text-[#625B5D] w-full pt-1">
                            {item.answer}
                          </p>
                        )}
                      </div>
                    );
                  })}
                </div>

                {/* Contact Row */}
                <div className="flex flex-row items-center pt-[8px] gap-[10px] w-full">
                  {/* icon/phone */}
                  <svg
                    width="18"
                    height="18"
                    viewBox="0 0 24 24"
                    fill="none"
                    xmlns="http://www.w3.org/2000/svg"
                    className="w-[18px] h-[18px] text-[#800020] shrink-0"
                    aria-hidden="true"
                  >
                    <path
                      d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z"
                      stroke="currentColor"
                      strokeWidth="1.8"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                  </svg>
                  <span className="font-sans font-medium text-[15px] leading-[25px] text-[#800020]">
                    ติดต่อสอบถาม: 0xx-xxx-xxxx · LINE @xxxxxx
                  </span>
                </div>
              </div>
            </div>
          </div>
        </section>
      </main>
      <Footer />
    </div>
  );
}