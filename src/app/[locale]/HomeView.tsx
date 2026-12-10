"use client";

// หน้าแรก / Home
import { useState } from "react";
import { useFormatter, useTranslations } from "next-intl";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import ProductCard from "@/components/ProductCard";
import Button from "@/components/Button";
import StepCard from "@/components/StepCard";
import { UNIT_PRICE } from "@/lib/pricing";

import { Link } from "@/i18n/navigation";
import PoloSlideshow from "@/components/PoloSlideshow";
import { SIZE_CHART, SIZES } from "@/lib/pricing";
import { getOrderWindowState, type OrderWindow } from "@/lib/order-window";

// คำถาม/คำตอบแต่ละภาษาอยู่ใน messages ที่ Home.faq.<key>.q และ .a
const FAQ_KEYS = ["payment", "pickup", "changeSize", "wrongSlip"] as const;

/** หัวข้อของแต่ละส่วน: แถบทองสั้น ๆ ด้านบน + หัวข้อตัวหนา */
function SectionTitle({ children, id }: { children: React.ReactNode; id?: string }) {
  return (
    <div className="flex flex-col gap-4">
      <span className="block h-[3px] w-10 bg-gold" aria-hidden="true" />
      <h2 id={id} className="font-heading text-[28px] sm:text-[34px] lg:text-[40px] font-bold leading-[1.15] text-ink">
        {children}
      </h2>
    </div>
  );
}

// ไอคอนของแต่ละขั้นตอน (เส้น 1.8px สีเลือดหมู)
const stepIconClass = "w-[22px] h-[22px]";
const STEP_ICONS = {
  pay: (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" className={stepIconClass} aria-hidden="true">
      <rect x="3" y="3" width="7" height="7" rx="1" />
      <rect x="14" y="3" width="7" height="7" rx="1" />
      <rect x="3" y="14" width="7" height="7" rx="1" />
      <path d="M14 14h3v3M21 14v.01M14 21h3M21 17v4h-.01" />
    </svg>
  ),
  slip: (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" className={stepIconClass} aria-hidden="true">
      <path d="M12 15V4M7.5 8.5 12 4l4.5 4.5" />
      <path d="M4 15v3a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-3" />
    </svg>
  ),
  receive: (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" className={stepIconClass} aria-hidden="true">
      <path d="M21 8 12 3 3 8v8l9 5 9-5V8Z" />
      <path d="m3 8 9 5 9-5M12 13v8" />
    </svg>
  ),
};

export default function HomeView({ orderWindow }: { orderWindow: OrderWindow }) {
  const t = useTranslations("Home");
  const format = useFormatter();
  // ป้ายบน hero: บอกสถานะรอบการจองตามที่ super admin ตั้งไว้
  const windowState = getOrderWindowState(orderWindow);
  const formatDay = (iso: string) =>
    format.dateTime(new Date(iso), { day: "numeric", month: "long", timeZone: "Asia/Bangkok" });
  const badgeText =
    windowState === "closed"
      ? t("badgeClosed")
      : windowState === "upcoming"
        ? t("badgeUpcoming", { date: formatDay(orderWindow.opensAt!) })
        : orderWindow.closesAt
          ? t("badgeOpenUntil", { date: formatDay(orderWindow.closesAt) })
          : t("badgeOpen");
  const [openFaqIndex, setOpenFaqIndex] = useState<number | null>(0);

  const toggleFaq = (index: number) => {
    setOpenFaqIndex((prev) => (prev === index ? null : index));
  };

  return (
    <div className="flex min-h-screen flex-col bg-page">
      <Header />
      <main className="flex-1 flex flex-col">
        {/* ส่วนที่ 1: Hero — พื้นเลือดหมูเต็มแถบ ปิดท้ายด้วยแถบทอง */}
        <section className="relative w-full bg-burgundy overflow-hidden border-b-[6px] border-gold">
          {/* ตัวอักษร ENGi จาง ๆ เป็นลายพื้นหลัง */}
          <span
            aria-hidden="true"
            className="pointer-events-none select-none absolute -right-8 -bottom-16 font-heading font-bold text-[260px] lg:text-[340px] leading-none text-white/[0.04]"
          >
            ENGi
          </span>

          <div className="relative mx-auto w-full max-w-[1280px] px-6 sm:px-10 py-14 lg:py-20">
            <div className="flex flex-col-reverse lg:flex-row items-center justify-between gap-12 lg:gap-16">
              <div className="flex flex-col gap-7 max-w-[600px] text-left">
                <div className="inline-flex items-center gap-2 pl-2.5 pr-3.5 py-1.5 rounded-full text-[13px] font-semibold bg-black/15 text-white ring-1 ring-white/15 w-fit">
                  {/* จุดกะพริบเฉพาะตอนเปิดรับจองอยู่ */}
                  <span className="relative flex size-2">
                    {windowState === "open" && <span className="absolute inset-0 rounded-full bg-accent animate-ping opacity-60" />}
                    <span className={`relative size-2 rounded-full ${windowState === "open" ? "bg-accent" : "bg-white/50"}`} />
                  </span>
                  <span>{badgeText}</span>
                </div>

                <h1 className="font-heading font-bold text-white text-[40px] sm:text-[52px] lg:text-[60px] leading-[1.08] flex flex-col">
                  <span>{t("heroTitle1")}</span>
                  <span className="text-gold-soft">{t("heroTitle2")}</span>
                </h1>

                <p className="font-sans text-[16px] sm:text-[17px] text-white/80 leading-[1.7] flex flex-col max-w-[540px]">
                  <span>{t("heroDesc1")}</span>
                  <span>{t("heroDesc2")}</span>
                </p>

                <div className="flex flex-wrap items-center gap-3 pt-1">
                  <Link href="/order/size">
                    <Button
                      variant="Secondary"
                      label={t("orderNow")}
                      rightIcon={
                        <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="size-[18px]" aria-hidden="true">
                          <path d="M4 10h12M11 5l5 5-5 5" />
                        </svg>
                      }
                      className="!bg-white !text-burgundy !border-white hover:!bg-gold-soft"
                    />
                  </Link>
                  {/* เลื่อนหน้าลงไปที่การ์ดตารางไซซ์ด้านล่างแบบนุ่มนวล */}
                  <Button
                    variant="Ghost"
                    label={t("sizeChart")}
                    onClick={() =>
                      document
                        .getElementById("size-chart")
                        ?.scrollIntoView({ behavior: "smooth", block: "start" })
                    }
                    className="!text-white !border-white/40 !border-[1.5px] hover:!bg-white/10 hover:!border-white"
                  />
                </div>
              </div>

              {/* การ์ดสินค้า เอียงเล็กน้อยเหมือนป้ายแขวนเสื้อ */}
              <div className="flex justify-center lg:justify-end w-full lg:w-auto shrink-0">
                <div className="lg:rotate-[2deg] transition-transform duration-500 hover:rotate-0">
                  <ProductCard
                    customImage={<PoloSlideshow sizes="300px" priority />}
                    title={t("productTitle")}
                    subtitle={t("productSubtitle")}
                    price={UNIT_PRICE}
                    badgeText="Pre-Order"
                    // ไม่ใส่ปุ่มสั่งจองในการ์ด เพราะมีปุ่ม "สั่งจองเลย" ใต้คำอธิบายใน Hero อยู่แล้ว
                    hideAction
                    className="!shadow-[0_30px_60px_-20px_rgba(0,0,0,0.45)] !border-transparent"
                  />
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* ส่วนที่ 2: ขั้นตอนการสั่งจอง — เส้นทาง 4 จุดต่อกัน */}
        <section className="w-full bg-white">
          <div className="mx-auto w-full max-w-[1280px] px-6 sm:px-10 py-16 lg:py-24">
            <SectionTitle>{t("howTitle")}</SectionTitle>

            <ol className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-x-8 gap-y-10 pt-10 lg:pt-14">
              <StepCard stepNumber={1} title={t("steps.size.title")} description={t("steps.size.desc")} />
              <StepCard stepNumber={2} icon={STEP_ICONS.pay} title={t("steps.pay.title")} description={t("steps.pay.desc")} />
              <StepCard stepNumber={3} icon={STEP_ICONS.slip} title={t("steps.slip.title")} description={t("steps.slip.desc")} />
              <StepCard stepNumber={4} icon={STEP_ICONS.receive} title={t("steps.receive.title")} description={t("steps.receive.desc")} isLast />
            </ol>
          </div>
        </section>

        {/* ส่วนที่ 3: เสื้อที่เปิดให้สั่งจอง */}
        <section className="w-full bg-page">
          <div className="mx-auto w-full max-w-[1280px] px-6 sm:px-10 pt-16 lg:pt-24 pb-8">
            <SectionTitle>{t("preorderTitle")}</SectionTitle>

            <div className="mt-10 lg:mt-12 grid md:grid-cols-[minmax(0,360px)_1fr] overflow-hidden bg-white border border-line rounded-[20px] shadow-card">
              {/* รูปเสื้อ */}
              <div className="relative h-[380px] md:h-auto md:min-h-[420px] bg-burgundy-tint">
                <PoloSlideshow sizes="360px" initialIndex={1} />
              </div>

              {/* ข้อมูลและปุ่มสั่งจอง */}
              <div className="flex flex-col gap-5 p-6 sm:p-8 lg:p-10">
                <span className="inline-flex items-center gap-2 w-fit px-3 py-1 rounded-full bg-[#E4F3EA] text-[#1B7A43] font-sans font-semibold text-[13px] leading-[21px]">
                  <span className="size-1.5 rounded-full bg-current" aria-hidden="true" />
                  {t("openBadge")}
                </span>

                <h3 className="font-heading font-bold text-[24px] sm:text-[30px] leading-[1.25] text-ink">
                  {t("showcaseTitle")}
                </h3>

                <p className="font-sans text-[15px] sm:text-[16px] leading-[1.7] text-ink-soft max-w-[60ch]">
                  {t("showcaseDesc")}
                </p>

                {/* ไซซ์ที่มี — หน้าตาเหมือนป้ายไซซ์ที่เย็บติดคอเสื้อ */}
                <ul className="flex flex-wrap items-center gap-2" aria-label={t("sizeCol")}>
                  {SIZES.map((size) => (
                    <li
                      key={size}
                      className="flex items-center justify-center h-10 min-w-[48px] px-3 rounded-[8px] border border-line bg-page font-heading font-semibold text-[14px] text-ink"
                    >
                      {size}
                    </li>
                  ))}
                </ul>

                <div className="mt-auto pt-5 border-t border-line flex flex-wrap items-end justify-between gap-4">
                  <div className="flex items-baseline gap-2">
                    <span className="font-heading font-bold text-[44px] leading-none text-burgundy">{UNIT_PRICE}</span>
                    <span className="font-sans text-[16px] text-ink-soft">{t("baht")}</span>
                  </div>

                  <Link href="/order/size">
                    <Button variant="Primary" label={t("orderNow")} />
                  </Link>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* ส่วนที่ 4: ตารางไซซ์ และ คำถามที่พบบ่อย */}
        <section className="w-full bg-page">
          <div className="mx-auto w-full max-w-[1280px] px-6 sm:px-10 pt-8 pb-16 lg:pb-24">
            <div className="grid lg:grid-cols-2 items-start gap-8">
              {/* การ์ดตารางไซซ์ */}
              <div id="size-chart" className="scroll-mt-[96px] flex flex-col gap-6 p-6 sm:p-8 bg-white border border-line rounded-[20px] shadow-card">
                <h2 className="font-heading font-bold text-[24px] sm:text-[28px] leading-[1.2] text-ink">
                  {t("sizeChartTitle")}
                </h2>

                <div className="w-full overflow-hidden rounded-[12px] border border-line">
                  <table className="w-full text-[15px]">
                    <thead className="bg-burgundy text-white">
                      <tr>
                        <th scope="col" className="px-5 py-3 text-left font-semibold">{t("sizeCol")}</th>
                        <th scope="col" className="px-5 py-3 text-center font-semibold">{t("chestCol")}</th>
                        <th scope="col" className="px-5 py-3 text-center font-semibold">{t("lengthCol")}</th>
                      </tr>
                    </thead>
                    <tbody>
                      {SIZE_CHART.map((row) => (
                        <tr key={row.size} className="border-t border-line first:border-t-0 even:bg-page/70 hover:bg-burgundy-tint transition-colors">
                          <th scope="row" className="px-5 py-3 text-left font-heading font-semibold text-ink">{row.size}</th>
                          <td className="px-5 py-3 text-center text-ink">{row.chest}</td>
                          <td className="px-5 py-3 text-center text-ink">{row.length}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>

              {/* การ์ดคำถามที่พบบ่อย */}
              <div className="flex flex-col gap-4 p-6 sm:p-8 bg-white border border-line rounded-[20px] shadow-card">
                <h2 className="font-heading font-bold text-[24px] sm:text-[28px] leading-[1.2] text-ink">
                  {t("faqTitle")}
                </h2>

                <div className="flex flex-col w-full divide-y divide-line border-y border-line">
                  {FAQ_KEYS.map((faqKey, idx) => {
                    const isOpen = openFaqIndex === idx;
                    return (
                      <div key={faqKey} className="w-full">
                        <button
                          type="button"
                          onClick={() => toggleFaq(idx)}
                          aria-expanded={isOpen}
                          className="group flex w-full items-center justify-between gap-4 py-4 text-left cursor-pointer"
                        >
                          <span className={`font-sans font-semibold text-[16px] leading-[26px] transition-colors ${isOpen ? "text-burgundy" : "text-ink group-hover:text-burgundy"}`}>
                            {t(`faq.${faqKey}.q`)}
                          </span>
                          <span
                            className={`flex size-8 shrink-0 items-center justify-center rounded-full transition-all duration-300 ${isOpen ? "bg-burgundy text-white rotate-45" : "bg-surface-sunken text-ink-soft group-hover:bg-burgundy-tint group-hover:text-burgundy"}`}
                            aria-hidden="true"
                          >
                            <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" className="size-3.5">
                              <path d="M8 3v10M3 8h10" />
                            </svg>
                          </span>
                        </button>

                        {isOpen && (
                          <p className="font-sans text-[15px] leading-[1.7] text-ink-soft pb-5 pr-12">
                            {t(`faq.${faqKey}.a`)}
                          </p>
                        )}
                      </div>
                    );
                  })}
                </div>

                {/* ช่องทางติดต่อ */}
                <div className="flex items-start gap-3 mt-2 p-4 rounded-[12px] bg-burgundy-tint">
                  <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-burgundy text-white">
                    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" className="size-[16px]" aria-hidden="true">
                      <path
                        d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z"
                        stroke="currentColor"
                        strokeWidth="2"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      />
                    </svg>
                  </span>
                  <div className="flex flex-col gap-0.5 min-w-0">
                    <span className="font-sans font-semibold text-[15px] leading-[24px] text-burgundy break-words">
                      {t("contact")}
                    </span>
                    <span className="font-sans text-[14px] leading-[22px] text-ink-soft">
                      {t("contactPerson")}
                    </span>
                  </div>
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
