// เลือกไซซ์
"use client";

import { useEffect, useState, useTransition } from "react";
import { useTranslations } from "next-intl";
import { useRouter } from "@/i18n/navigation";
import Image from "next/image";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import Button from "@/components/Button";
import Stepper from "@/components/Stepper";
import PoloSlideshow from "@/components/PoloSlideshow";
import { reserveOrderNumber } from "@/server/actions/orders";

// ข้อความของแต่ละจุดเด่นอยู่ใน messages ที่ SizePage.features.<key>
const features = [
  { key: "collar", src: "/CollarPolo.png" },
  { key: "logo", src: "/LogoPolo.png" },
  { key: "sleeve", src: "/RightPolo.png" },
] as const;
const sizes = ["S", "M", "L", "XL", "2XL", "3XL"];
// ตารางไซซ์ (หน่วย: นิ้ว) — ค่าตัวอย่าง ให้แก้เป็นขนาดจริงจากร้านผลิตเสื้อ
const sizeChart = [
  { size: "S", chest: 36, length: 26 },
  { size: "M", chest: 38, length: 27 },
  { size: "L", chest: 40, length: 28 },
  { size: "XL", chest: 42, length: 29 },
  { size: "2XL", chest: 44, length: 30 },
  { size: "3XL", chest: 46, length: 31 },
];
const images = [
  { src: "/FrontPolo.png", altKey: "front" },
  { src: "/BackPolo.png", altKey: "back" },
] as const;

const price = 350;
const minQuantity = 1;
const maxQuantity = 10;

export default function SelectSizePage() {
  const router = useRouter();
  const t = useTranslations("SizePage");
  const tPolo = useTranslations("Polo");
  const tc = useTranslations("Common");
  const slides = images.map((image) => ({ src: image.src, alt: tPolo(image.altKey) }));

  // state = ค่าที่เปลี่ยนได้เมื่อผู้ใช้กด แล้วหน้าจะวาดใหม่ตามค่าล่าสุด
  const [selectedSize, setSelectedSize] = useState("M");
  const [quantity, setQuantity] = useState(1);
  const [activeImage, setActiveImage] = useState(0); // 0 = หน้า, 1 = หลัง
  const [sizeChartOpen, setSizeChartOpen] = useState(false);
  // isReserving = กำลังขอเลขคำสั่งซื้อจากเซิร์ฟเวอร์ (ปุ่มจะหมุนรอ)
  const [isReserving, startReserving] = useTransition();
  const [reserveError, setReserveError] = useState(false);

  // กด Esc เพื่อปิดตารางไซซ์
  useEffect(() => {
    if (!sizeChartOpen) return;
    function handleKey(event: KeyboardEvent) {
      if (event.key === "Escape") setSizeChartOpen(false);
    }
    window.addEventListener("keydown", handleKey);
    return () => window.removeEventListener("keydown", handleKey);
  }, [sizeChartOpen]);

  function decreaseQuantity() {
    setQuantity(Math.max(minQuantity, quantity - 1));
  }

  function increaseQuantity() {
    setQuantity(Math.min(maxQuantity, quantity + 1));
  }

  function goToPayment() {
    setReserveError(false);
    startReserving(async () => {
      try {
        // ขอเลขคำสั่งซื้อจริงจากฐานข้อมูล (เช่น ENG-000001)
        const orderNumber = await reserveOrderNumber();
        // ส่งไซซ์และจำนวนที่เลือกไปทาง URL ให้หน้าชำระเงินแสดงยอดถูกต้อง
        router.push(`/orders/${orderNumber}/payment?size=${selectedSize}&qty=${quantity}`);
      } catch {
        setReserveError(true);
      }
    });
  }

  return (
    <div className="flex flex-col min-h-screen bg-page">
      <Header />
      <main className="flex-1">
        <div className="mx-auto max-w-[1440px] px-6 lg:px-[120px] py-8">
          <div>
            <Stepper current={1} />
          </div>

          <div className="mt-6 lg:mt-8 grid gap-6 lg:grid-cols-2 lg:grid-rows-[auto_1fr] lg:gap-x-14 lg:gap-y-0">
            {/* ชื่อเสื้อ + ราคา (มือถือ: อยู่บนสุด / จอใหญ่: ขวาบน) */}
            <div className="lg:col-start-2 lg:row-start-1">
              <h1 className="lg:mt-4 font-display text-[44px] sm:text-6xl lg:text-7xl font-medium leading-[0.95] tracking-tight">
                Engineering{" "}
                <span className="italic text-burgundy lg:block">Polo.</span>
              </h1>
              <p className="mt-3 text-secondary lg:text-lg">
                {t("subtitle")}
              </p>
              <div className="mt-3 lg:mt-5 flex items-baseline gap-2">
                <span className="font-heading text-[32px] lg:text-[40px] font-semibold text-accent">
                  {price}
                </span>
                <span className="text-secondary">
                  {t("perPiece")}
                </span>
              </div>
            </div>

            {/* รูปเสื้อ (มือถือ: ใต้ชื่อ / จอใหญ่: ซ้ายเต็มความสูง) */}
            <div className="lg:col-start-1 lg:row-start-1 lg:row-span-2">
              <div className="relative aspect-[27/25] overflow-hidden rounded-2xl bg-[#F7E9EC]">
                <PoloSlideshow
                  slides={slides}
                  activeIndex={activeImage}
                  onIndexChange={setActiveImage}
                  sizes="(min-width: 1024px) 50vw, 100vw"
                  priority
                />
              </div>
              <div className="mt-4 flex gap-3">
                {slides.map((image, index) => (
                  <button
                    key={image.src}
                    type="button"
                    onClick={() => setActiveImage(index)}
                    aria-pressed={index === activeImage}
                    aria-label={image.alt}
                    className={`relative h-[140px] w-[112px] overflow-hidden rounded-xl border-2 bg-[#F7E9EC] cursor-pointer transition-colors duration-500 ${index === activeImage ? "border-burgundy" : "border-transparent hover:border-[#E6DDDA]"}`}
                  >
                    <Image
                      src={image.src}
                      alt=""
                      fill
                      sizes="112px"
                      className="object-cover"
                    />
                  </button>
                ))}
              </div>
            </div>

            {/* เลือกไซซ์ จำนวน สรุป ปุ่ม (มือถือ: ใต้รูป / จอใหญ่: ขวาล่าง) */}
            <div className="lg:col-start-2 lg:row-start-2">
              <hr className="lg:mt-6 border-[#E6DDDA]" />
              <div className="mt-6 flex items-baseline gap-2">
                <span className="font-heading text-lg font-semibold">{t("chooseSize")}</span>
                <span className="text-sm text-secondary">{t("selected", { size: selectedSize })}</span>
                <button
                  type="button"
                  onClick={() => setSizeChartOpen(true)}
                  className="ml-auto text-sm font-semibold text-burgundy cursor-pointer hover:underline"
                >
                  {t("viewSizeChart")}
                </button>
              </div>
              <div className="mt-3 grid grid-cols-3 sm:grid-cols-6 gap-2">
                {sizes.map((size) => (
                  <button key={size} type="button" onClick={() => setSelectedSize(size)} aria-pressed={size === selectedSize} className={`h-12 rounded-xl border font-semibold cursor-pointer
                    ${size === selectedSize ? "bg-burgundy text-white border-burgundy":"bg-white border-[#E6DDDA] hover:border-burgundy"}`
                  }>
                    {size}
                  </button>
                ))}
              </div>
              <div className="mt-6 flex items-center justify-between">
                <span className="font-heading text-lg font-semibold">{t("quantity")}</span>
                <div className="inline-flex items-center rounded-xl border border-[#E6DDDA] bg-white">
                  <button
                    type="button"
                    onClick={decreaseQuantity}
                    disabled={quantity <= minQuantity}
                    aria-label={t("decrease")}
                    className="size-11 text-xl cursor-pointer disabled:cursor-not-allowed disabled:opacity-30"
                  >
                    -
                  </button>
                  <span className="w-10 text-center font-semibold">{quantity}</span>
                  <button
                    type="button"
                    onClick={increaseQuantity}
                    disabled={quantity >= maxQuantity}
                    aria-label={t("increase")}
                    className="size-11 text-xl cursor-pointer disabled:cursor-not-allowed disabled:opacity-30"
                  >
                    +
                  </button>
                </div>
              </div>

              {/* กล่องสรุป */}
              <div className="mt-6 flex flex-col gap-2 rounded-2xl border border-[#E6DDDA] bg-white px-5 py-4">
                <div className="flex justify-between text-sm text-secondary">
                  <span>{t("lineItem", { size: selectedSize, quantity })}</span>
                  <span>{tc("baht", { amount: price * quantity })}</span>
                </div>
                <div className="flex items-baseline justify-between">
                  <span className="font-semibold">{t("total")}</span>
                  <span className="font-heading text-xl font-semibold text-accent">{tc("baht", { amount: price * quantity })}</span>
                </div>
              </div>

              <Button
                fullWidth
                label={t("next")}
                className="mt-4"
                onClick={goToPayment}
                isLoading={isReserving}
                disabled={isReserving}
              />
              {reserveError && (
                <p className="mt-2 text-sm text-red-700" role="alert">
                  {t("reserveError")}
                </p>
              )}
            </div>
          </div>

          {/* รายละเอียดเสื้อ */}
          <section className="mt-16 border-t border-[#E6DDDA] pt-12">
            <div className="flex items-center gap-3 text-xs font-semibold tracking-[0.2em] text-burgundy">
              <span className="h-px w-10 bg-burgundy" />
              GARMENT DETAILS
            </div>
            <h2 className="mt-3 font-heading text-3xl font-semibold">{t("detailsTitle")}</h2>
            <div className="mt-8 grid gap-5 sm:grid-cols-3">
              {features.map((feature) => (
                <div key={feature.key}>
                  <div className="relative aspect-[510/197] overflow-hidden rounded-xl bg-[#F7E9EC]">
                    <Image
                      src={feature.src}
                      alt={t(`features.${feature.key}`)}
                      fill
                      sizes="(min-width: 640px) 33vw, 100vw"
                      className="object-cover"
                    />
                  </div>
                  <p className="mt-3 font-semibold">{t(`features.${feature.key}`)}</p>
                </div>
              ))}
            </div>
          </section>
        </div>
      </main>
      <Footer />

      {/* ตารางไซซ์ (หน้าต่างลอย) */}
      {sizeChartOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4"
          onClick={() => setSizeChartOpen(false)}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="size-chart-title"
            className="w-full max-w-md rounded-2xl bg-white p-6 shadow-xl"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <h2 id="size-chart-title" className="font-heading text-xl font-semibold">
                {t("sizeChartTitle")}
              </h2>
              <button
                type="button"
                onClick={() => setSizeChartOpen(false)}
                aria-label={t("closeSizeChart")}
                className="flex size-9 items-center justify-center rounded-full text-xl text-secondary cursor-pointer hover:bg-[#F3EEEC]"
              >
                ×
              </button>
            </div>
            <p className="mt-1 text-sm text-secondary">{t("sizeChartHint")}</p>

            <table className="mt-4 w-full text-center text-sm">
              <thead>
                <tr className="border-b border-[#E6DDDA] text-secondary">
                  <th className="py-2 font-medium">{t("sizeCol")}</th>
                  <th className="py-2 font-medium">{t("chestCol")}</th>
                  <th className="py-2 font-medium">{t("lengthCol")}</th>
                </tr>
              </thead>
              <tbody>
                {sizeChart.map((row) => (
                  <tr
                    key={row.size}
                    onClick={() => {
                      setSelectedSize(row.size);
                      setSizeChartOpen(false);
                    }}
                    className={`border-b border-[#E6DDDA] last:border-0 cursor-pointer ${row.size === selectedSize ? "bg-[#F7E9EC] font-semibold text-burgundy" : "hover:bg-[#FAF7F5]"}`}
                  >
                    <td className="py-2.5">{row.size}</td>
                    <td className="py-2.5">{row.chest}</td>
                    <td className="py-2.5">{row.length}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}