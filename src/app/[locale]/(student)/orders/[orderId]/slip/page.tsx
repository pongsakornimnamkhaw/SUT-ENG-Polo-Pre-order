// อัปโหลดสลิป
"use client";

import { useRef, useState, useTransition } from "react";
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
import { isValidSize, UNIT_PRICE } from "@/lib/pricing";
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
  const banks = bankCodes.map((code) => ({ value: code, label: t(`banks.${code}`) }));
  const { orderId } = useParams<{ orderId: string }>();

  // ไซซ์/จำนวนส่งต่อมาจากหน้าชำระเงิน เช่น ?size=XL&qty=3 (ถ้าไม่มีหรือค่าแปลก ใช้ M × 1)
  const searchParams = useSearchParams();
  const sizeParam = searchParams.get("size") ?? "";
  const size = isValidSize(sizeParam) ? sizeParam : "M";
  const qtyParam = Number(searchParams.get("qty"));
  const quantity = Number.isInteger(qtyParam) && qtyParam >= 1 && qtyParam <= 10 ? qtyParam : 1;
  const total = price * quantity;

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
    formData.set("slip", slipFile);
    formData.set("orderNumber", orderId);
    formData.set("size", size);
    formData.set("quantity", String(quantity));
    setSubmitError("");
    startSubmitting(async () => {
      const result = await submitOrderWithSlip(formData);
      if (!result.ok) {
        setSubmitError(result.error);
        return;
      }
      setSubmitted(true);
      setTimeout(() => router.push("/orders"), 1500);
    });
  }

  return (
    <div className="flex flex-col min-h-screen bg-page">
      <Header />
      <main className="flex-1">
        <div className="mx-auto max-w-[1440px] px-6 lg:px-[120px] py-8">
          <Stepper current={3} />

          <h1 className="mt-8 font-heading text-[28px] sm:text-[34px] font-semibold">
            {t("title")}
          </h1>
          <p className="mt-2 text-secondary">
            {t("subtitle")}
          </p>

          <form
            onSubmit={handleSubmit}
            className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1fr)_440px]"
          >
            {/* ฝั่งซ้าย: แนบสลิป + ข้อมูลการโอน */}
            <div className="rounded-2xl border border-[#E6DDDA] bg-white p-6">
              <h2 className="font-heading text-lg font-semibold">{t("attach")}</h2>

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
                <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-2 rounded-xl border border-[#E6DDDA] p-4">
                  <div className="flex size-12 shrink-0 items-center justify-center rounded-lg bg-[#F3EEEC] text-xs font-semibold text-secondary">
                    {slipFile.type === "application/pdf" ? "PDF" : "IMG"}
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="truncate font-semibold">{slipFile.name}</p>
                    <p className="text-sm text-green-700">
                      {t("fileChosen", { size: (slipFile.size / 1024 / 1024).toFixed(1) })}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={openFilePicker}
                    className="flex w-full shrink-0 items-center gap-1 pl-16 text-sm font-semibold text-burgundy cursor-pointer hover:underline sm:w-auto sm:pl-0"
                  >
                    <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="2.5" className="size-4 text-green-700" aria-hidden="true">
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
                  className={`mt-4 flex flex-col items-center justify-center rounded-xl border-2 border-dashed px-6 py-12 text-center cursor-pointer transition-colors ${isDragging ? "border-burgundy bg-[#F3DDE2]" : "border-burgundy/60 bg-[#F7E9EC] hover:bg-[#F3DDE2]"}`}
                >
                  <span className="flex size-11 items-center justify-center rounded-full bg-white text-burgundy shadow-sm">
                    <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" className="size-5" aria-hidden="true">
                      <path d="M10 14V4M6 8l4-4 4 4M4 16h12" />
                    </svg>
                  </span>
                  <p className="mt-4 font-medium">
                    {t("dropHint")} <span className="font-semibold text-burgundy">{t("chooseFile")}</span>
                  </p>
                  <p className="mt-1 text-sm text-secondary">
                    {t("accepted")}
                  </p>
                </div>
              )}

              {fileError && (
                <p className="mt-2 text-sm text-red-700" role="alert">
                  {fileError}
                </p>
              )}

              <h2 className="mt-8 font-heading text-lg font-semibold">{t("transferInfo")}</h2>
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
                    <p className="mt-1 text-sm text-red-700" role="alert">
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
                    <p className="mt-1 text-sm text-red-700" role="alert">
                      {timeError}
                    </p>
                  )}
                </div>
                <FormField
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
                  <p className="mt-1 text-sm text-red-700" role="alert">
                    {bankError}
                  </p>
                )}
              </div>
            </div>

            {/* ฝั่งขวา: สรุป + หมายเหตุ + ปุ่ม */}
            <div className="flex flex-col gap-4">
              <OrderSummary orderId={orderId} size={size} quantity={quantity} price={price} />

              <div className="flex gap-2 rounded-xl bg-[#EAF1FB] p-4 text-sm text-[#1F4E99]">
                <span aria-hidden="true">ⓘ</span>
                <p>{t("note")}</p>
              </div>

              {submitError && (
                <p className="rounded-xl bg-[#FCE8E6] p-4 text-sm text-[#B42318]" role="alert">
                  {t(`errors.${submitError}`)}
                </p>
              )}
              {submitted ? (
                <p className="rounded-xl bg-green-50 p-4 text-center font-semibold text-green-800" role="status">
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
                href={`/orders/${orderId}/payment?size=${size}&qty=${quantity}`}
                className="py-2 text-center text-sm font-semibold text-burgundy hover:underline"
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
