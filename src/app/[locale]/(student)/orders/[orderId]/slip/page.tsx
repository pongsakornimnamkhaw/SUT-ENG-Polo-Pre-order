// อัปโหลดสลิป
"use client";

import { useEffect, useRef, useState, useTransition } from "react";
import { useParams, useSearchParams } from "next/navigation";
import { useTranslations } from "next-intl";
import { Link, useRouter } from "@/i18n/navigation";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import Button from "@/components/Button";
import Stepper from "@/components/Stepper";
import OrderSummary from "@/components/OrderSummary";
import FormField from "@/components/FormField";
import SelectField from "@/components/SelectField";
import DatePicker from "@/components/DatePicker";
import TimePicker from "@/components/TimePicker";
import { useCurrentUser } from "@/components/CurrentUserProvider";
import {
  getShippingFee,
  isValidDeliveryMethod,
  isValidSize,
  UNIT_PRICE,
  type DeliveryMethod,
} from "@/lib/pricing";
import { clearCheckoutDraft, loadCheckoutDraft } from "@/lib/checkout-draft";
import {
  validateShippingFields,
  type ShippingAddressInput,
  type ShippingFieldErrorKey,
} from "@/lib/shipping";
import {
  getExistingOrderDraft,
  type ExistingOrderDraft,
} from "@/server/actions/orders";
import { submitOrderWithSlip } from "@/server/actions/slips";

// ราคาต่อตัว (ตอนต่อฐานข้อมูล: ดึงจากตาราง orders ตาม orderId แทน)
const price = UNIT_PRICE;

// ไฟล์ที่รับได้ และขนาดสูงสุด 5 MB
const acceptedTypes = ["image/jpeg", "image/png", "application/pdf"];
const maxFileSize = 5 * 1024 * 1024;

// ชื่อธนาคารแต่ละภาษาอยู่ใน messages ที่ SlipPage.banks.<รหัส>
const bankCodes = ["kbank", "scb", "bbl", "ktb", "bay", "ttb", "gsb", "other"] as const;

export default function UploadSlipPage() {
  const router = useRouter();
  const t = useTranslations("SlipPage");
  const td = useTranslations("Delivery");
  const currentUser = useCurrentUser();
  const banks = bankCodes.map((code) => ({ value: code, label: t(`banks.${code}`) }));
  const { orderId } = useParams<{ orderId: string }>();

  // ไซซ์/จำนวน/วิธีจัดส่งส่งต่อมาจากหน้าชำระเงิน เช่น ?size=XL&qty=3&delivery=shipping
  const searchParams = useSearchParams();
  const sizeParam = searchParams.get("size") ?? "";
  const size = isValidSize(sizeParam) ? sizeParam : "M";
  const qtyParam = Number(searchParams.get("qty"));
  const quantity = Number.isInteger(qtyParam) && qtyParam >= 1 && qtyParam <= 10 ? qtyParam : 1;
  const deliveryParam = searchParams.get("delivery") ?? "";
  const urlDelivery: DeliveryMethod = isValidDeliveryMethod(deliveryParam)
    ? deliveryParam
    : "pickup";

  // โหลดข้อมูลคำสั่งซื้อเดิม (กรณีส่งสลิปใหม่หลังถูกปฏิเสธ) และ draft จาก sessionStorage
  const [existingOrder, setExistingOrder] = useState<ExistingOrderDraft | null>(null);
  const [draftShipping, setDraftShipping] = useState<ShippingAddressInput | null>(null);
  const [draftChecked, setDraftChecked] = useState(false);

  // ฟอร์มที่อยู่สำรอง เผื่อผู้ใช้เลือกจัดส่งพัสดุแล้วเปิดแท็บใหม่/sessionStorage หาย
  const [recipientName, setRecipientName] = useState(() => currentUser?.fullName ?? "");
  const [recipientPhone, setRecipientPhone] = useState(() => currentUser?.phone ?? "");
  const [shippingAddress, setShippingAddress] = useState("");
  const [shippingPostalCode, setShippingPostalCode] = useState("");
  const [shippingErrors, setShippingErrors] = useState<
    Partial<Record<ShippingFieldErrorKey, true>>
  >({});

  useEffect(() => {
    let cancelled = false;
    Promise.resolve()
      .then(async () => {
        const draft = loadCheckoutDraft(orderId);
        const existing = await getExistingOrderDraft(orderId);
        return { draft, existing };
      })
      .then(({ draft, existing }) => {
        if (cancelled) return;
        setExistingOrder(existing);
        if (draft?.shipping) {
          setDraftShipping(draft.shipping);
          setRecipientName(draft.shipping.recipientName);
          setRecipientPhone(draft.shipping.recipientPhone);
          setShippingAddress(draft.shipping.shippingAddress);
          setShippingPostalCode(draft.shipping.shippingPostalCode);
        }
        setDraftChecked(true);
      })
      .catch(() => {
        if (!cancelled) setDraftChecked(true);
      });
    return () => {
      cancelled = true;
    };
  }, [orderId]);

  const effectiveDelivery: DeliveryMethod = existingOrder?.deliveryMethod ?? urlDelivery;
  const effectiveShippingFee = existingOrder
    ? existingOrder.shippingFee
    : getShippingFee(effectiveDelivery);
  const total = price * quantity + effectiveShippingFee;
  const needsShippingFallbackForm =
    draftChecked && !existingOrder && effectiveDelivery === "shipping" && !draftShipping;

  const previewShipping: ShippingAddressInput | null =
    existingOrder?.shipping ?? draftShipping;

  const fileInputRef = useRef<HTMLInputElement>(null);
  const [slipFile, setSlipFile] = useState<File | null>(null);
  const [fileError, setFileError] = useState("");
  const [isDragging, setIsDragging] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  // isSubmitting = กำลังส่งข้อมูลไปเซิร์ฟเวอร์, submitError = รหัสข้อผิดพลาดที่เซิร์ฟเวอร์ตอบกลับ
  const [isSubmitting, startSubmitting] = useTransition();
  const [submitError, setSubmitError] = useState("");
  const [dateError, setDateError] = useState("");
  const [timeError, setTimeError] = useState("");
  const [bankError, setBankError] = useState("");

  // ตรวจไฟล์ก่อนรับ: ต้องเป็น JPG/PNG/PDF และไม่เกิน 5 MB
  function handleFile(file: File | undefined) {
    if (!file) return;
    if (!acceptedTypes.includes(file.type)) {
      setFileError(t("errorType"));
      return;
    }
    if (file.size > maxFileSize) {
      setFileError(t("errorSize"));
      return;
    }
    setFileError("");
    setSlipFile(file);
  }

  function openFilePicker() {
    fileInputRef.current?.click();
  }

  function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!slipFile) {
      setFileError(t("errorRequired"));
      return;
    }
    // รวมข้อมูลทุกช่องในฟอร์ม + ไฟล์สลิป + ข้อมูลคำสั่งซื้อ แล้วส่งไปบันทึกที่เซิร์ฟเวอร์
    const formData = new FormData(event.currentTarget);
    // ช่องวันที่ เวลา และธนาคารเป็นแบบที่ทำเอง เบราว์เซอร์จึงไม่เตือนให้ ต้องตรวจเอง
    const missingDate = !formData.get("transferDate");
    const missingTime = !formData.get("transferTime");
    const missingBank = !formData.get("bank");
    setDateError(missingDate ? t("dateRequired") : "");
    setTimeError(missingTime ? t("timeRequired") : "");
    setBankError(missingBank ? t("bankRequired") : "");
    if (missingDate || missingTime || missingBank) return;

    // ตรวจและแนบข้อมูลจัดส่งพัสดุสำหรับคำสั่งซื้อใหม่ที่เลือกจัดส่ง
    if (!existingOrder && effectiveDelivery === "shipping") {
      const checked = validateShippingFields(
        draftShipping ?? {
          recipientName,
          recipientPhone,
          shippingAddress,
          shippingPostalCode,
        },
      );
      if (!checked.ok) {
        setShippingErrors(checked.fieldErrors);
        return;
      }
      setShippingErrors({});
      formData.set("recipientName", checked.data.recipientName);
      formData.set("recipientPhone", checked.data.recipientPhone);
      formData.set("shippingAddress", checked.data.shippingAddress);
      formData.set("shippingPostalCode", checked.data.shippingPostalCode);
    }

    formData.set("slip", slipFile);
    formData.set("orderNumber", orderId);
    formData.set("size", size);
    formData.set("quantity", String(quantity));
    formData.set("deliveryMethod", effectiveDelivery);
    setSubmitError("");
    startSubmitting(async () => {
      const result = await submitOrderWithSlip(formData);
      if (!result.ok) {
        setSubmitError(result.error);
        return;
      }
      clearCheckoutDraft(orderId);
      setSubmitted(true);
      setTimeout(() => router.push("/orders"), 1500);
    });
  }

  return (
    <div className="flex flex-col min-h-screen bg-page">
      <Header />
      <main className="flex-1">
        <div className="mx-auto max-w-[1280px] px-6 sm:px-10 py-8">
          <Stepper current={3} />

          <h1 className="mt-8 font-heading text-[28px] sm:text-[36px] font-bold leading-[1.2] text-ink">
            {t("title")}
          </h1>
          <p className="mt-2 text-ink-soft">
            {t("subtitle")}
          </p>

          <form
            onSubmit={handleSubmit}
            className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1fr)_440px]"
          >
            {/* ฝั่งซ้าย: แนบสลิป + ข้อมูลการโอน */}
            <div className="rounded-[20px] border border-line bg-white shadow-card p-6 sm:p-8">
              <h2 className="font-heading text-[19px] font-bold text-ink">{t("attach")}</h2>

              {/* ช่องเลือกไฟล์ (ซ่อนไว้ กดผ่านกล่องลากวางแทน) */}
              <input
                ref={fileInputRef}
                type="file"
                accept=".jpg,.jpeg,.png,.pdf"
                className="hidden"
                onChange={(event) => {
                  handleFile(event.target.files?.[0]);
                  event.target.value = "";
                }}
              />

              {slipFile ? (
                // ไฟล์ที่เลือกแล้ว
                // มือถือ: ปุ่ม "เปลี่ยนไฟล์" ลงไปบรรทัดใหม่ใต้ชื่อไฟล์ ชื่อไฟล์จะได้มีที่แสดง / จอใหญ่: อยู่ด้านขวาเหมือนเดิม
                <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-2 rounded-[14px] border border-[#BFE3CC] bg-[#F3FAF5] p-4">
                  <div className="flex size-12 shrink-0 items-center justify-center rounded-[10px] bg-white font-heading text-xs font-bold text-[#1B7A43] ring-1 ring-[#BFE3CC]">
                    {slipFile.type === "application/pdf" ? "PDF" : "IMG"}
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="truncate font-semibold text-ink">{slipFile.name}</p>
                    <p className="text-sm text-[#1B7A43]">
                      {t("fileChosen", { size: (slipFile.size / 1024 / 1024).toFixed(1) })}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={openFilePicker}
                    className="flex w-full shrink-0 items-center gap-1 pl-16 text-sm font-semibold text-burgundy cursor-pointer hover:underline sm:w-auto sm:pl-0"
                  >
                    <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="2.5" className="size-4 text-[#1B7A43]" aria-hidden="true">
                      <path d="M4 8.5l2.5 2.5L12 5.5" />
                    </svg>
                    {t("changeFile")}
                  </button>
                </div>
              ) : (
                // กล่องลากวาง
                <div
                  role="button"
                  tabIndex={0}
                  onClick={openFilePicker}
                  onKeyDown={(event) => {
                    if (event.key === "Enter" || event.key === " ") {
                      event.preventDefault();
                      openFilePicker();
                    }
                  }}
                  onDragOver={(event) => {
                    event.preventDefault();
                    setIsDragging(true);
                  }}
                  onDragLeave={() => setIsDragging(false)}
                  onDrop={(event) => {
                    event.preventDefault();
                    setIsDragging(false);
                    handleFile(event.dataTransfer.files[0]);
                  }}
                  className={`group mt-4 flex flex-col items-center justify-center rounded-[16px] border-2 border-dashed px-6 py-12 text-center cursor-pointer transition-colors ${isDragging ? "border-burgundy bg-burgundy-tint" : "border-line-strong bg-page hover:border-burgundy hover:bg-burgundy-tint"}`}
                >
                  <span className="flex size-12 items-center justify-center rounded-full bg-burgundy text-white shadow-[0_8px_18px_-10px_rgba(128,0,32,0.7)] transition-transform duration-300 group-hover:-translate-y-0.5">
                    <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" className="size-5" aria-hidden="true">
                      <path d="M10 14V4M6 8l4-4 4 4M4 16h12" />
                    </svg>
                  </span>
                  <p className="mt-4 font-medium text-ink">
                    {t("dropHint")} <span className="font-semibold text-burgundy">{t("chooseFile")}</span>
                  </p>
                  <p className="mt-1 text-sm text-ink-faint">
                    {t("accepted")}
                  </p>
                </div>
              )}

              {fileError && (
                <p className="mt-2 text-sm font-medium text-[#B42318]" role="alert">
                  {fileError}
                </p>
              )}

              <h2 className="mt-8 pt-8 border-t border-line font-heading text-[19px] font-bold text-ink">{t("transferInfo")}</h2>
              <div className="mt-4 grid gap-4 sm:grid-cols-3">
                <div>
                  <DatePicker
                    label={t("date")}
                    name="transferDate"
                    disableFuture
                    error={dateError}
                    onChange={() => setDateError("")}
                  />
                  {dateError && (
                    <p className="mt-1 text-sm font-medium text-[#B42318]" role="alert">
                      {dateError}
                    </p>
                  )}
                </div>
                {/* เวลาโอน: แบบ 24 ชั่วโมง เหมือนกันทุกเครื่อง */}
                <div>
                  <TimePicker
                    label={t("time")}
                    name="transferTime"
                    error={timeError}
                    onChange={() => setTimeError("")}
                  />
                  {timeError && (
                    <p className="mt-1 text-sm font-medium text-[#B42318]" role="alert">
                      {timeError}
                    </p>
                  )}
                </div>
                <FormField
                  key={`amount-${total}`}
                  label={t("amount")}
                  type="text"
                  name="amount"
                  defaultValue={total.toFixed(2)}
                  required
                />
              </div>
              <div className="mt-4">
                <SelectField
                  label={t("bank")}
                  placeholder={t("bankPlaceholder")}
                  options={banks}
                  name="bank"
                  error={bankError}
                  onChange={() => setBankError("")}
                  icon={
                    // ไอคอนธนาคาร
                    <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" className="size-5 shrink-0 text-burgundy" aria-hidden="true">
                      <path d="M3 8l7-4.5L17 8M4.5 8v7M8.5 8v7M11.5 8v7M15.5 8v7M3 16.5h14" />
                    </svg>
                  }
                />
                {bankError && (
                  <p className="mt-1 text-sm font-medium text-[#B42318]" role="alert">
                    {bankError}
                  </p>
                )}
              </div>

              {needsShippingFallbackForm && (
                <div className="mt-8 border-t border-line pt-8">
                  <h2 className="font-heading text-[19px] font-bold text-ink">
                    {td("addressSectionTitle")}
                  </h2>
                  <p className="mt-2 rounded-[12px] border border-[#F3D9A8] bg-[#FFF4E0] px-4 py-3 text-sm text-[#8A4A12]">
                    {t("missingShippingDraft")}
                  </p>
                  <div className="mt-4 grid gap-3.5 sm:grid-cols-2">
                    <div>
                      <label htmlFor="slip-recipient-name" className="block text-sm font-medium text-ink">
                        {td("recipientName")} <span className="text-burgundy">*</span>
                      </label>
                      <input
                        id="slip-recipient-name"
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
                      <label htmlFor="slip-recipient-phone" className="block text-sm font-medium text-ink">
                        {td("recipientPhone")} <span className="text-burgundy">*</span>
                      </label>
                      <input
                        id="slip-recipient-phone"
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
                      <label htmlFor="slip-shipping-address" className="block text-sm font-medium text-ink">
                        {td("shippingAddress")} <span className="text-burgundy">*</span>
                      </label>
                      <textarea
                        id="slip-shipping-address"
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
                      <label htmlFor="slip-shipping-postal" className="block text-sm font-medium text-ink">
                        {td("shippingPostalCode")} <span className="text-burgundy">*</span>
                      </label>
                      <input
                        id="slip-shipping-postal"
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

            {/* ฝั่งขวา: สรุป + หมายเหตุ + ปุ่ม */}
            <div className="flex flex-col gap-4">
              <OrderSummary
                orderId={orderId}
                size={size}
                quantity={quantity}
                price={price}
                deliveryMethod={effectiveDelivery}
                shippingFee={effectiveShippingFee}
                shippingInfo={previewShipping}
              />

              <div className="flex gap-2.5 rounded-[12px] border border-[#CBDCF3] bg-[#EAF1FB] p-4 text-sm leading-[1.6] text-[#1F4E99]">
                <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" className="mt-0.5 size-[18px] shrink-0" aria-hidden="true"><circle cx="10" cy="10" r="7.5" /><path d="M10 9v4.5M10 6.5v.01" /></svg>
                <p>{t("note")}</p>
              </div>

              {submitError && (
                <p className="rounded-[12px] border border-[#F5C2C0] bg-[#FCE8E6] p-4 text-sm font-medium text-[#B42318]" role="alert">
                  {t(`errors.${submitError}`)}
                </p>
              )}
              {submitted ? (
                <p className="rounded-[12px] border border-[#BFE3CC] bg-[#E4F3EA] p-4 text-center font-heading font-semibold text-[#1B7A43]" role="status">
                  {t("success")}
                </p>
              ) : (
                <Button
                  fullWidth
                  type="submit"
                  label={t("confirm")}
                  isLoading={isSubmitting}
                  disabled={isSubmitting}
                />
              )}

              <Link
                href={`/orders/${orderId}/payment?size=${size}&qty=${quantity}&delivery=${effectiveDelivery}`}
                className="py-2 text-center text-sm font-semibold text-burgundy underline-offset-4 hover:underline"
              >
                {t("backToQr")}
              </Link>
            </div>
          </form>
        </div>
      </main>
      <Footer />
    </div>
  );
}
