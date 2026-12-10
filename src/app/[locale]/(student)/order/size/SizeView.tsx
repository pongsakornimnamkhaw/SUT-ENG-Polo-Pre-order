// เลือกไซซ์
"use client";

import { useEffect, useState, useTransition } from "react";
import { useFormatter, useTranslations } from "next-intl";
import { useRouter } from "@/i18n/navigation";
import Image from "next/image";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import Button from "@/components/Button";
import Stepper from "@/components/Stepper";
import PoloSlideshow from "@/components/PoloSlideshow";
import { useCurrentUser } from "@/components/CurrentUserProvider";
import {
  calculateSubtotal,
  calculateTotal,
  getShippingFee,
  MAX_QUANTITY,
  MIN_QUANTITY,
  SHIPPING_FEE,
  SIZE_CHART,
  SIZES,
  UNIT_PRICE,
  type DeliveryMethod,
  type Size,
} from "@/lib/pricing";
import { validateShippingFields, type ShippingFieldErrorKey } from "@/lib/shipping";
import { saveCheckoutDraft } from "@/lib/checkout-draft";
import { reserveOrderNumber } from "@/server/actions/orders";
import { getOrderWindowState, type OrderWindow } from "@/lib/order-window";

// ข้อความของแต่ละจุดเด่นอยู่ใน messages ที่ SizePage.features.<key>
const features = [
  { key: "collar", src: "/CollarPolo.png" },
  { key: "logo", src: "/LogoPolo.png" },
  { key: "sleeve", src: "/RightPolo.png" },
] as const;
const images = [
  { src: "/FrontPolo.png", altKey: "front" },
  { src: "/BackPolo.png", altKey: "back" },
] as const;

export default function SizeView({ orderWindow }: { orderWindow: OrderWindow }) {
  const router = useRouter();
  const t = useTranslations("SizePage");
  const format = useFormatter();
  // นอกช่วงเปิดรับจอง → แสดงประกาศและปิดปุ่มสั่งจอง (เซิร์ฟเวอร์ก็ปฏิเสธอีกชั้น)
  const windowState = getOrderWindowState(orderWindow);
  const formatDate = (iso: string) =>
    format.dateTime(new Date(iso), { day: "numeric", month: "long", hour: "2-digit", minute: "2-digit", timeZone: "Asia/Bangkok" });
  const tPolo = useTranslations("Polo");
  const tc = useTranslations("Common");
  const td = useTranslations("Delivery");
  const currentUser = useCurrentUser();
  const slides = images.map((image) => ({ src: image.src, alt: tPolo(image.altKey) }));

  // state = ค่าที่เปลี่ยนได้เมื่อผู้ใช้กด แล้วหน้าจะวาดใหม่ตามค่าล่าสุด
  const [selectedSize, setSelectedSize] = useState<Size>("M");
  const [quantity, setQuantity] = useState(1);
  const [deliveryMethod, setDeliveryMethod] = useState<DeliveryMethod>("pickup");
  const [recipientName, setRecipientName] = useState(() => currentUser?.fullName ?? "");
  const [recipientPhone, setRecipientPhone] = useState(() => currentUser?.phone ?? "");
  const [shippingAddress, setShippingAddress] = useState("");
  const [shippingPostalCode, setShippingPostalCode] = useState("");
  const [shippingErrors, setShippingErrors] = useState<
    Partial<Record<ShippingFieldErrorKey, true>>
  >({});
  const [activeImage, setActiveImage] = useState(0); // 0 = หน้า, 1 = หลัง
  const [sizeChartOpen, setSizeChartOpen] = useState(false);
  // isReserving = กำลังขอเลขคำสั่งซื้อจากเซิร์ฟเวอร์ (ปุ่มจะหมุนรอ)
  const [isReserving, startReserving] = useTransition();
  const [reserveError, setReserveError] = useState<"reserveError" | "orderClosed" | "orderNotOpen" | null>(null);

  const subtotal = calculateSubtotal(quantity);
  const shippingFee = getShippingFee(deliveryMethod);
  const total = calculateTotal(quantity, deliveryMethod);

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
    setQuantity(Math.max(MIN_QUANTITY, quantity - 1));
  }

  function increaseQuantity() {
    setQuantity(Math.min(MAX_QUANTITY, quantity + 1));
  }

  function goToPayment() {
    setReserveError(null);

    let validatedShipping: {
      recipientName: string;
      recipientPhone: string;
      shippingAddress: string;
      shippingPostalCode: string;
    } | null = null;

    if (deliveryMethod === "shipping") {
      const checked = validateShippingFields({
        recipientName,
        recipientPhone,
        shippingAddress,
        shippingPostalCode,
      });
      if (!checked.ok) {
        setShippingErrors(checked.fieldErrors);
        return;
      }
      setShippingErrors({});
      validatedShipping = checked.data;
    } else {
      setShippingErrors({});
    }

    startReserving(async () => {
      try {
        // ขอเลขคำสั่งซื้อจริงจากฐานข้อมูล (เช่น ENG-000001)
        const result = await reserveOrderNumber();
        if (!result.ok) {
          // รอบการจองปิด/ยังไม่เปิดระหว่างที่เปิดหน้านี้ค้างไว้
          setReserveError(result.error);
          router.refresh();
          return;
        }
        // เก็บที่อยู่จัดส่งไว้ใน sessionStorage ชั่วคราว (ไม่ส่ง PII ผ่าน URL)
        if (deliveryMethod === "shipping" && validatedShipping) {
          saveCheckoutDraft(result.orderNumber, {
            size: selectedSize,
            quantity,
            deliveryMethod: "shipping",
            shipping: validatedShipping,
          });
        }
        // ส่งไซซ์ จำนวน และวิธีจัดส่งไปทาง URL ให้หน้าชำระเงินแสดงยอดถูกต้อง
        router.push(
          `/orders/${result.orderNumber}/payment?size=${selectedSize}&qty=${quantity}&delivery=${deliveryMethod}`,
        );
      } catch {
        setReserveError("reserveError");
      }
    });
  }

  return (
    <div className="flex flex-col min-h-screen bg-page">
      <Header />
      <main className="flex-1">
        <div className="mx-auto max-w-[1280px] px-6 sm:px-10 py-8">
          <div>
            <Stepper current={1} />
          </div>

          <div className="mt-6 lg:mt-8 grid gap-6 lg:grid-cols-2 lg:grid-rows-[auto_1fr] lg:gap-x-14 lg:gap-y-0">
            {/* ชื่อเสื้อ + ราคา (มือถือ: อยู่บนสุด / จอใหญ่: ขวาบน) */}
            <div className="lg:col-start-2 lg:row-start-1">
              <h1 className="lg:mt-4 font-display text-[44px] sm:text-6xl lg:text-[76px] font-bold leading-[0.95] tracking-[-0.02em] text-ink">
                Engineering{" "}
                <span className="text-burgundy lg:block">Polo<span className="text-gold">.</span></span>
              </h1>
              <p className="mt-4 text-ink-soft lg:text-lg leading-[1.6]">
                {t("subtitle")}
              </p>
              <div className="mt-3 lg:mt-5 flex items-baseline gap-2">
                <span className="font-heading text-[34px] lg:text-[44px] font-bold leading-none text-burgundy">
                  {UNIT_PRICE}
                </span>
                <span className="text-secondary">
                  {t("perPiece")}
                </span>
              </div>
            </div>

            {/* รูปเสื้อ (มือถือ: ใต้ชื่อ / จอใหญ่: ซ้ายเต็มความสูง) */}
            <div className="lg:col-start-1 lg:row-start-1 lg:row-span-2">
              <div className="relative aspect-[27/25] overflow-hidden rounded-[20px] bg-burgundy-tint ring-1 ring-line">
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
                    className={`relative h-[120px] w-[96px] sm:h-[140px] sm:w-[112px] overflow-hidden rounded-[14px] border-2 bg-burgundy-tint cursor-pointer transition-[border-color,opacity] duration-300 ${index === activeImage ? "border-burgundy" : "border-transparent opacity-70 hover:opacity-100 hover:border-line-strong"}`}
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
              <hr className="lg:mt-6 border-line" />
              <div className="mt-6 flex items-baseline gap-2">
                <span className="font-heading text-[18px] font-bold text-ink">{t("chooseSize")}</span>
                <span className="text-sm text-ink-faint">{t("selected", { size: selectedSize })}</span>
                <button
                  type="button"
                  onClick={() => setSizeChartOpen(true)}
                  className="ml-auto text-sm font-semibold text-burgundy cursor-pointer underline-offset-4 hover:underline"
                >
                  {t("viewSizeChart")}
                </button>
              </div>
              <div className="mt-3 grid grid-cols-3 sm:grid-cols-5 gap-2">
                {SIZES.map((size) => (
                  <button key={size} type="button" onClick={() => setSelectedSize(size)} aria-pressed={size === selectedSize} className={`h-12 rounded-[10px] border font-heading font-semibold cursor-pointer transition-colors
                    ${size === selectedSize ? "bg-burgundy text-white border-burgundy shadow-[0_8px_18px_-10px_rgba(128,0,32,0.7)]":"bg-white text-ink border-line hover:border-burgundy hover:text-burgundy"}`
                  }>
                    {size}
                  </button>
                ))}
              </div>
              <div className="mt-6 flex items-center justify-between">
                <span className="font-heading text-[18px] font-bold text-ink">{t("quantity")}</span>
                <div className="inline-flex items-center rounded-[10px] border border-line bg-white p-1">
                  <button
                    type="button"
                    onClick={decreaseQuantity}
                    disabled={quantity <= MIN_QUANTITY}
                    aria-label={t("decrease")}
                    className="size-10 rounded-[8px] text-ink cursor-pointer transition-colors hover:bg-surface-sunken disabled:cursor-not-allowed disabled:opacity-30 disabled:hover:bg-transparent"
                  >
                    <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" className="mx-auto size-4" aria-hidden="true"><path d="M3 8h10" /></svg>
                  </button>
                  <span className="w-10 text-center font-heading text-[18px] font-bold text-ink">{quantity}</span>
                  <button
                    type="button"
                    onClick={increaseQuantity}
                    disabled={quantity >= MAX_QUANTITY}
                    aria-label={t("increase")}
                    className="size-10 rounded-[8px] text-ink cursor-pointer transition-colors hover:bg-surface-sunken disabled:cursor-not-allowed disabled:opacity-30 disabled:hover:bg-transparent"
                  >
                    <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" className="mx-auto size-4" aria-hidden="true"><path d="M8 3v10M3 8h10" /></svg>
                  </button>
                </div>
              </div>

              {/* เลือกวิธีรับเสื้อ */}
              <div className="mt-6">
                <span className="font-heading text-[18px] font-bold text-ink">
                  {td("methodLabel")}
                </span>
                <div className="mt-3 grid grid-cols-1 gap-2.5 sm:grid-cols-2" role="radiogroup" aria-label={td("methodLabel")}>
                  <button
                    type="button"
                    role="radio"
                    aria-checked={deliveryMethod === "pickup"}
                    onClick={() => {
                      setDeliveryMethod("pickup");
                      setShippingErrors({});
                    }}
                    className={`flex flex-col items-start rounded-[12px] border p-4 text-left cursor-pointer transition-colors ${
                      deliveryMethod === "pickup"
                        ? "border-burgundy bg-burgundy-tint/60 shadow-[0_8px_18px_-14px_rgba(128,0,32,0.5)]"
                        : "border-line bg-white hover:border-burgundy/60"
                    }`}
                  >
                    <div className="flex w-full items-center justify-between gap-2">
                      <span className="font-heading text-[15px] font-bold text-ink">
                        {td("pickup")}
                      </span>
                      <span className="shrink-0 rounded-full bg-[#E4F3EA] px-2.5 py-0.5 text-xs font-semibold text-[#1B7A43]">
                        {tc("free")}
                      </span>
                    </div>
                    <span className="mt-1 text-xs leading-relaxed text-ink-soft">
                      {td("pickupDesc")}
                    </span>
                  </button>

                  <button
                    type="button"
                    role="radio"
                    aria-checked={deliveryMethod === "shipping"}
                    onClick={() => setDeliveryMethod("shipping")}
                    className={`flex flex-col items-start rounded-[12px] border p-4 text-left cursor-pointer transition-colors ${
                      deliveryMethod === "shipping"
                        ? "border-burgundy bg-burgundy-tint/60 shadow-[0_8px_18px_-14px_rgba(128,0,32,0.5)]"
                        : "border-line bg-white hover:border-burgundy/60"
                    }`}
                  >
                    <div className="flex w-full items-center justify-between gap-2">
                      <span className="font-heading text-[15px] font-bold text-ink">
                        {td("shipping")}
                      </span>
                      <span className="shrink-0 rounded-full bg-burgundy-tint px-2.5 py-0.5 text-xs font-semibold text-burgundy">
                        +{tc("baht", { amount: SHIPPING_FEE })}
                      </span>
                    </div>
                    <span className="mt-1 text-xs leading-relaxed text-ink-soft">
                      {td("shippingDesc", { fee: SHIPPING_FEE })}
                    </span>
                  </button>
                </div>

                {deliveryMethod === "shipping" && (
                  <div className="mt-4 rounded-[14px] border border-line bg-white p-5">
                    <p className="font-heading text-[16px] font-bold text-ink">
                      {td("addressSectionTitle")}
                    </p>
                    <p className="mt-0.5 text-xs leading-relaxed text-ink-soft">
                      {td("addressSectionHint")}
                    </p>
                    <div className="mt-4 grid gap-3.5 sm:grid-cols-2">
                      <div>
                        <label htmlFor="size-recipient-name" className="block text-sm font-medium text-ink">
                          {td("recipientName")} <span className="text-burgundy">*</span>
                        </label>
                        <input
                          id="size-recipient-name"
                          type="text"
                          value={recipientName}
                          onChange={(event) => {
                            setRecipientName(event.target.value);
                            setShippingErrors((prev) => ({ ...prev, recipientName: undefined }));
                          }}
                          placeholder={td("recipientNamePlaceholder")}
                          maxLength={100}
                          className={`mt-1.5 h-11 w-full rounded-[10px] border bg-white px-3.5 text-sm text-ink outline-none transition-colors ${
                            shippingErrors.recipientName
                              ? "border-[#B42318]"
                              : "border-line-strong focus:border-burgundy"
                          }`}
                        />
                        {shippingErrors.recipientName && (
                          <p className="mt-1 text-xs font-medium text-[#B42318]" role="alert">
                            {td("errors.recipientName")}
                          </p>
                        )}
                      </div>

                      <div>
                        <label htmlFor="size-recipient-phone" className="block text-sm font-medium text-ink">
                          {td("recipientPhone")} <span className="text-burgundy">*</span>
                        </label>
                        <input
                          id="size-recipient-phone"
                          type="tel"
                          value={recipientPhone}
                          onChange={(event) => {
                            setRecipientPhone(event.target.value);
                            setShippingErrors((prev) => ({ ...prev, recipientPhone: undefined }));
                          }}
                          placeholder={td("recipientPhonePlaceholder")}
                          maxLength={15}
                          className={`mt-1.5 h-11 w-full rounded-[10px] border bg-white px-3.5 text-sm text-ink outline-none transition-colors ${
                            shippingErrors.recipientPhone
                              ? "border-[#B42318]"
                              : "border-line-strong focus:border-burgundy"
                          }`}
                        />
                        {shippingErrors.recipientPhone && (
                          <p className="mt-1 text-xs font-medium text-[#B42318]" role="alert">
                            {td("errors.recipientPhone")}
                          </p>
                        )}
                      </div>

                      <div className="sm:col-span-2">
                        <label htmlFor="size-shipping-address" className="block text-sm font-medium text-ink">
                          {td("shippingAddress")} <span className="text-burgundy">*</span>
                        </label>
                        <textarea
                          id="size-shipping-address"
                          rows={3}
                          value={shippingAddress}
                          onChange={(event) => {
                            setShippingAddress(event.target.value);
                            setShippingErrors((prev) => ({ ...prev, shippingAddress: undefined }));
                          }}
                          placeholder={td("shippingAddressPlaceholder")}
                          maxLength={500}
                          className={`mt-1.5 w-full rounded-[10px] border bg-white px-3.5 py-2.5 text-sm text-ink outline-none transition-colors ${
                            shippingErrors.shippingAddress
                              ? "border-[#B42318]"
                              : "border-line-strong focus:border-burgundy"
                          }`}
                        />
                        {shippingErrors.shippingAddress && (
                          <p className="mt-1 text-xs font-medium text-[#B42318]" role="alert">
                            {td("errors.shippingAddress")}
                          </p>
                        )}
                      </div>

                      <div>
                        <label htmlFor="size-shipping-postal" className="block text-sm font-medium text-ink">
                          {td("shippingPostalCode")} <span className="text-burgundy">*</span>
                        </label>
                        <input
                          id="size-shipping-postal"
                          type="text"
                          inputMode="numeric"
                          value={shippingPostalCode}
                          onChange={(event) => {
                            setShippingPostalCode(event.target.value.replace(/\D/g, "").slice(0, 5));
                            setShippingErrors((prev) => ({
                              ...prev,
                              shippingPostalCode: undefined,
                            }));
                          }}
                          placeholder={td("shippingPostalCodePlaceholder")}
                          maxLength={5}
                          className={`mt-1.5 h-11 w-full rounded-[10px] border bg-white px-3.5 text-sm text-ink outline-none transition-colors ${
                            shippingErrors.shippingPostalCode
                              ? "border-[#B42318]"
                              : "border-line-strong focus:border-burgundy"
                          }`}
                        />
                        {shippingErrors.shippingPostalCode && (
                          <p className="mt-1 text-xs font-medium text-[#B42318]" role="alert">
                            {td("errors.shippingPostalCode")}
                          </p>
                        )}
                      </div>
                    </div>
                  </div>
                )}
              </div>

              {/* กล่องสรุป */}
              <div className="mt-6 flex flex-col gap-2.5 rounded-[14px] border border-line bg-white px-5 py-4">
                <div className="flex justify-between text-sm text-secondary">
                  <span>{t("lineItem", { size: selectedSize, quantity })}</span>
                  <span>{tc("baht", { amount: subtotal })}</span>
                </div>
                <div className="flex justify-between text-sm text-secondary">
                  <span>
                    {td("methodLabel")}:{" "}
                    <strong className="font-medium text-ink">
                      {deliveryMethod === "shipping" ? td("shippingShort") : td("pickupShort")}
                    </strong>
                  </span>
                  <span>
                    {shippingFee === 0 ? tc("free") : tc("baht", { amount: shippingFee })}
                  </span>
                </div>
                <div className="flex items-baseline justify-between border-t border-dashed border-line-strong pt-3">
                  <span className="font-semibold text-ink">{t("total")}</span>
                  <span className="font-heading text-[26px] font-bold leading-none text-burgundy">
                    {tc("baht", { amount: total })}
                  </span>
                </div>
              </div>

              {windowState === "open" ? (
                <>
                  <Button
                    fullWidth
                    label={t("next")}
                    className="mt-4"
                    onClick={goToPayment}
                    isLoading={isReserving}
                    disabled={isReserving}
                  />
                  {orderWindow.closesAt && (
                    <p className="mt-2 text-center text-[13px] text-ink-faint">
                      {t("closesAt", { date: formatDate(orderWindow.closesAt) })}
                    </p>
                  )}
                </>
              ) : (
                // ยังไม่เปิด / ปิดรับแล้ว: แทนปุ่มด้วยประกาศ
                <div role="status" className="mt-4 rounded-[12px] border border-line bg-surface-sunken px-5 py-4 text-center">
                  <p className="font-heading text-[17px] font-bold text-ink">
                    {windowState === "closed" ? t("orderClosed") : t("orderNotOpen")}
                  </p>
                  <p className="mt-1 text-[14px] text-ink-soft">
                    {windowState === "closed"
                      ? t("orderClosedBody")
                      : t("orderNotOpenBody", { date: formatDate(orderWindow.opensAt!) })}
                  </p>
                </div>
              )}
              {reserveError && windowState === "open" && (
                <p className="mt-2 text-sm font-medium text-[#B42318]" role="alert">
                  {reserveError === "reserveError" ? t("reserveError") : reserveError === "orderClosed" ? t("orderClosed") : t("orderNotOpen")}
                </p>
              )}
            </div>
          </div>

          {/* รายละเอียดเสื้อ */}
          <section className="mt-16 border-t border-line pt-12">
            <span className="block h-[3px] w-10 bg-gold" aria-hidden="true" />
            <h2 className="mt-4 font-heading text-[28px] sm:text-[34px] font-bold text-ink">{t("detailsTitle")}</h2>
            <div className="mt-8 grid gap-5 sm:grid-cols-3">
              {features.map((feature) => (
                <div key={feature.key}>
                  <div className="relative aspect-[510/197] overflow-hidden rounded-[14px] bg-burgundy-tint ring-1 ring-line">
                    <Image
                      src={feature.src}
                      alt={t(`features.${feature.key}`)}
                      fill
                      sizes="(min-width: 640px) 33vw, 100vw"
                      className="object-cover"
                    />
                  </div>
                  <p className="mt-3 font-heading text-[17px] font-semibold text-ink">{t(`features.${feature.key}`)}</p>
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
          className="fixed inset-0 z-50 flex items-center justify-center bg-ink/50 p-4"
          onClick={() => setSizeChartOpen(false)}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="size-chart-title"
            className="max-h-[85vh] w-full max-w-md overflow-y-auto rounded-[20px] bg-white p-6 sm:p-7 shadow-xl"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <h2 id="size-chart-title" className="font-heading text-[22px] font-bold text-ink">
                {t("sizeChartTitle")}
              </h2>
              <button
                type="button"
                onClick={() => setSizeChartOpen(false)}
                aria-label={t("closeSizeChart")}
                className="flex size-9 items-center justify-center rounded-full text-ink-soft cursor-pointer transition-colors hover:bg-surface-sunken hover:text-ink"
              >
                <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" className="size-4" aria-hidden="true"><path d="M4 4l8 8M12 4l-8 8" /></svg>
              </button>
            </div>
            <p className="mt-1 text-sm text-secondary">{t("sizeChartHint")}</p>

            <table className="mt-5 w-full overflow-hidden rounded-[12px] text-center text-sm">
              <thead>
                <tr className="bg-burgundy text-white">
                  <th className="py-2.5 font-semibold">{t("sizeCol")}</th>
                  <th className="py-2.5 font-semibold">{t("chestCol")}</th>
                  <th className="py-2.5 font-semibold">{t("lengthCol")}</th>
                </tr>
              </thead>
              <tbody>
                {SIZE_CHART.map((row) => (
                  <tr
                    key={row.size}
                    onClick={() => {
                      setSelectedSize(row.size);
                      setSizeChartOpen(false);
                    }}
                    className={`border-b border-line last:border-0 cursor-pointer ${row.size === selectedSize ? "bg-burgundy-tint font-semibold text-burgundy" : "hover:bg-page"}`}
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