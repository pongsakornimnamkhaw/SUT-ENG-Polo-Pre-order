"use client";

// Popup สรุปคำสั่งซื้อ — เด้งขึ้นมาตอนกด "ดู" ในหน้าคำสั่งซื้อของฉัน
// รวมสินค้า/ยอดเงิน + รายละเอียดสลิปที่ผู้ใช้กรอกไว้ + รูปสลิป ไว้ในกล่องเดียว

import { useEffect, useRef, useState, useTransition } from "react";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { useFormatter, useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import Status from "@/components/Status";
import DatePicker from "@/components/DatePicker";
import TimePicker from "@/components/TimePicker";
import SelectField from "@/components/SelectField";
import FormField from "@/components/FormField";
import { BANK_CODES, SLIP_MAX_BYTES, SLIP_TYPES } from "@/lib/product";
import {
  formatFullShippingAddress,
  validateShippingFields,
  type ShippingFieldErrorKey,
} from "@/lib/shipping";
import { updateOrderShippingAddress, updateOrderSlip } from "@/server/actions/slips";
import { cancelMyOrder } from "@/server/actions/orders";
import type { MyOrder } from "@/server/queries/orders";

const TIME_ZONE = "Asia/Bangkok";

function formatBangkokDateValue(iso: string): string {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: TIME_ZONE,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date(iso));
}

function formatBangkokTimeValue(iso: string): string {
  return new Intl.DateTimeFormat("en-GB", {
    timeZone: TIME_ZONE,
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  }).format(new Date(iso));
}

export default function OrderDetailModal({ order, onClose }: { order: MyOrder; onClose: () => void }) {
  const router = useRouter();
  const t = useTranslations("OrderDetail");
  const tSummary = useTranslations("OrderSummary");
  const tSlip = useTranslations("SlipPage");
  const tPolo = useTranslations("Polo");
  const td = useTranslations("Delivery");
  const tc = useTranslations("Common");
  const format = useFormatter();

  const [isEditing, setIsEditing] = useState(false);
  const [newSlipFile, setNewSlipFile] = useState<File | null>(null);
  const [fileError, setFileError] = useState("");
  const [dateError, setDateError] = useState("");
  const [timeError, setTimeError] = useState("");
  const [bankError, setBankError] = useState("");
  const [editError, setEditError] = useState("");
  const [isSaving, startSaving] = useTransition();
  const fileInputRef = useRef<HTMLInputElement>(null);

  // แก้ไขที่อยู่จัดส่ง (อนุญาตสำหรับคำสั่งซื้อแบบจัดส่งที่ยังไม่ถูกยกเลิกและยังไม่ถูกส่งพัสดุ)
  const [isEditingAddress, setIsEditingAddress] = useState(false);
  const [recipientName, setRecipientName] = useState(order.recipientName ?? "");
  const [recipientPhone, setRecipientPhone] = useState(order.recipientPhone ?? "");
  const [shippingAddress, setShippingAddress] = useState(order.shippingAddress ?? "");
  const [shippingPostalCode, setShippingPostalCode] = useState(order.shippingPostalCode ?? "");
  const [addressFieldErrors, setAddressFieldErrors] = useState<
    Partial<Record<ShippingFieldErrorKey, true>>
  >({});
  const [addressError, setAddressError] = useState("");
  const [addressSaved, setAddressSaved] = useState(false);
  const [isSavingAddress, startSavingAddress] = useTransition();
  const [copiedTracking, setCopiedTracking] = useState(false);

  // กด Esc = ปิด และล็อกไม่ให้หน้าข้างหลังเลื่อนตามระหว่างเปิด popup
  useEffect(() => {
    function handleKey(event: KeyboardEvent) {
      if (event.key === "Escape") onClose();
    }
    document.addEventListener("keydown", handleKey);
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", handleKey);
      document.body.style.overflow = previousOverflow;
    };
  }, [onClose]);

  // วันเวลาแบบ "15 พ.ย. 2569 14:30" ตามเวลาประเทศไทย
  const dateTime = (iso: string) =>
    format.dateTime(new Date(iso), {
      timeZone: TIME_ZONE,
      day: "numeric",
      month: "short",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
      hour12: false,
    });
  const baht = (amount: number) => tc("baht", { amount: format.number(amount, { minimumFractionDigits: 2 }) });
  const bankName = (code: string) => (tSlip.has(`banks.${code}`) ? tSlip(`banks.${code}`) : code);

  const [slip, ...olderSlips] = order.slips;
  const banks = BANK_CODES.map((code) => ({ value: code, label: tSlip(`banks.${code}`) }));
  const canEditPending = order.statusCode === "pending";
  const canEditAddress =
    order.deliveryMethod === "shipping" &&
    order.shippedAt === null &&
    order.statusCode !== "cancelled";
  // ยกเลิกได้จนกว่าแอดมินจะอนุมัติ (ต้องกดยืนยันอีกครั้ง)
  const canCancel = order.statusCode === "pending" || order.statusCode === "rejected";
  const [confirmCancel, setConfirmCancel] = useState(false);
  const [cancelError, setCancelError] = useState(false);
  const [isCancelling, startCancelling] = useTransition();

  function startEditingAddress() {
    setRecipientName(order.recipientName ?? "");
    setRecipientPhone(order.recipientPhone ?? "");
    setShippingAddress(order.shippingAddress ?? "");
    setShippingPostalCode(order.shippingPostalCode ?? "");
    setAddressFieldErrors({});
    setAddressError("");
    setAddressSaved(false);
    setIsEditingAddress(true);
  }

  function handleSaveAddress(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const checked = validateShippingFields({
      recipientName,
      recipientPhone,
      shippingAddress,
      shippingPostalCode,
    });
    if (!checked.ok) {
      setAddressFieldErrors(checked.fieldErrors);
      return;
    }
    setAddressFieldErrors({});
    setAddressError("");
    setAddressSaved(false);
    startSavingAddress(async () => {
      const fd = new FormData();
      fd.set("orderNumber", order.orderNumber);
      fd.set("recipientName", checked.data.recipientName);
      fd.set("recipientPhone", checked.data.recipientPhone);
      fd.set("shippingAddress", checked.data.shippingAddress);
      fd.set("shippingPostalCode", checked.data.shippingPostalCode);
      const result = await updateOrderShippingAddress(fd);
      if (!result.ok) {
        setAddressError(result.error);
        if (result.fieldErrors) setAddressFieldErrors(result.fieldErrors);
        if (result.error === "alreadyShipped") {
          setIsEditingAddress(false);
          router.refresh();
        }
        return;
      }
      setIsEditingAddress(false);
      setAddressSaved(true);
      router.refresh();
    });
  }

  async function copyTrackingNumber() {
    if (!order.trackingNumber) return;
    try {
      await navigator.clipboard.writeText(order.trackingNumber);
      setCopiedTracking(true);
      setTimeout(() => setCopiedTracking(false), 2000);
    } catch {
      // ignore clipboard errors
    }
  }

  function cancelOrder() {
    setCancelError(false);
    startCancelling(async () => {
      const result = await cancelMyOrder(order.id);
      if (!result.ok) setCancelError(true);
      setConfirmCancel(false);
      router.refresh();
    });
  }

  function handleSelectSlipFile(file: File | undefined) {
    if (!file) return;
    if (!SLIP_TYPES.includes(file.type)) {
      setFileError(tSlip("errorType"));
      return;
    }
    if (file.size > SLIP_MAX_BYTES) {
      setFileError(tSlip("errorSize"));
      return;
    }
    setFileError("");
    setNewSlipFile(file);
  }

  function startEditing() {
    setNewSlipFile(null);
    setFileError("");
    setDateError("");
    setTimeError("");
    setBankError("");
    setEditError("");
    setIsEditing(true);
  }

  function handleSaveEdit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const formData = new FormData(event.currentTarget);
    const missingDate = !formData.get("transferDate");
    const missingTime = !formData.get("transferTime");
    const missingBank = !formData.get("bank");
    setDateError(missingDate ? tSlip("dateRequired") : "");
    setTimeError(missingTime ? tSlip("timeRequired") : "");
    setBankError(missingBank ? tSlip("bankRequired") : "");
    if (missingDate || missingTime || missingBank || fileError) return;

    formData.set("orderNumber", order.orderNumber);
    if (newSlipFile) {
      formData.set("slip", newSlipFile);
    } else {
      formData.delete("slip");
    }

    setEditError("");
    startSaving(async () => {
      const result = await updateOrderSlip(formData);
      if (!result.ok) {
        setEditError(result.error);
        if (result.error === "alreadyVerified") {
          setIsEditing(false);
          router.refresh();
        }
        return;
      }
      setIsEditing(false);
      setNewSlipFile(null);
      router.refresh();
    });
  }

  return (
    // พื้นหลังมืด: กดตรงนี้ = ปิด
    <div
      // มือถือ: เลื่อนขึ้นจากขอบล่างเต็มความกว้าง (bottom sheet) / จอตั้งแต่ sm: เด้งกลางจอ
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/40 sm:items-center sm:p-4"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="order-detail-title"
        onClick={(event) => event.stopPropagation()}
        // dvh = ความสูงจอจริงบนมือถือ (ไม่นับแถบที่อยู่ของเบราว์เซอร์)
        className="flex max-h-[90dvh] w-full max-w-[560px] flex-col overflow-hidden rounded-t-2xl bg-white shadow-xl sm:rounded-2xl"
      >
        {/* ขีดเล็กด้านบน บอกว่าเป็นแผ่นที่เลื่อนขึ้นมา (เฉพาะมือถือ) */}
        <div className="mx-auto mt-2 h-1 w-10 shrink-0 rounded-full bg-line-strong sm:hidden" aria-hidden="true" />

        {/* หัว popup: หมายเลข + สถานะ + ปุ่มปิด */}
        <div className="flex items-start justify-between gap-3 border-b border-line px-4 py-4 sm:gap-4 sm:px-6 sm:py-5">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2 sm:gap-3">
              <h2 id="order-detail-title" className="font-heading text-xl font-semibold sm:text-2xl">
                {order.orderNumber}
              </h2>
              <Status status={order.statusCode} />
            </div>
            <p className="mt-1 text-sm text-secondary">{t("orderedAt", { date: dateTime(order.orderedAt) })}</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={t("close")}
            autoFocus
            className="flex size-9 shrink-0 items-center justify-center rounded-full text-secondary hover:bg-burgundy-tint hover:text-burgundy cursor-pointer"
          >
            <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" className="size-4" aria-hidden="true">
              <path d="M4 4l8 8M12 4l-8 8" />
            </svg>
          </button>
        </div>

        {/* เนื้อหา (ยาวเกินจอ เลื่อนในกล่องได้) */}
        {/* pb เผื่อขอบล่างของ iPhone (แถบโฮม) */}
        <div className="overflow-y-auto overscroll-contain px-4 pt-4 pb-[calc(1.25rem+env(safe-area-inset-bottom))] sm:px-6 sm:pt-5 [scrollbar-width:thin]">
          {/* สินค้า */}
          <div className="flex items-center gap-4">
            <div className="relative size-16 shrink-0 overflow-hidden rounded-xl bg-burgundy-tint">
              <Image src="/FrontPolo.png" alt={tPolo("name")} fill sizes="64px" className="object-cover" />
            </div>
            <div className="min-w-0 flex-1">
              <p className="font-semibold">{tPolo("name")}</p>
              <p className="text-sm text-secondary">{tSummary("sizeQty", { size: order.size, quantity: order.quantity })}</p>
            </div>
          </div>

          <dl className="mt-4 flex flex-col gap-2 text-sm">
            <div className="flex justify-between">
              <dt className="text-secondary">{tSummary("unitPrice")}</dt>
              <dd className="font-semibold">{tc("baht", { amount: order.unitPrice })}</dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-secondary">{tSummary("deliveryMethod")}</dt>
              <dd className="font-semibold">
                {order.deliveryMethod === "shipping" ? td("shippingShort") : td("pickupShort")}
              </dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-secondary">{tSummary("shippingFee")}</dt>
              <dd className="font-semibold">
                {order.shippingFee === 0
                  ? tc("free")
                  : tc("baht", { amount: order.shippingFee })}
              </dd>
            </div>
            <div className="flex items-baseline justify-between border-t border-dashed border-line-strong pt-2">
              <dt className="font-semibold">{tSummary("total")}</dt>
              <dd className="font-heading text-xl font-semibold text-burgundy">{tc("baht", { amount: order.price })}</dd>
            </div>
          </dl>

          {/* การรับเสื้อ / การจัดส่งพัสดุ */}
          <div className="mt-6 border-t border-line pt-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="font-heading text-lg font-semibold text-ink">
                {t("deliveryTitle")}
              </h3>
              {order.statusCode !== "rejected" && order.statusCode !== "cancelled" && (
                <span
                  className={`inline-flex items-center rounded-full px-3 py-1 text-xs font-semibold ${
                    order.statusCode === "verified" &&
                    (order.deliveryMethod === "shipping" ? order.shippedAt : order.pickedUpAt)
                      ? "bg-[#E4F3EA] text-[#1B7A43]"
                      : order.statusCode === "verified"
                        ? "bg-[#EAF1FB] text-[#1F4E99]"
                        : "bg-surface-sunken text-ink-soft"
                  }`}
                >
                  {order.statusCode === "pending"
                    ? td("status.waitingVerify")
                    : order.deliveryMethod === "shipping"
                      ? order.shippedAt
                        ? td("status.shipped")
                        : td("status.waitingShip")
                      : order.pickedUpAt
                        ? td("status.pickedUp")
                        : td("status.readyPickup")}
                </span>
              )}
            </div>

            {order.deliveryMethod === "pickup" ? (
              <div className="mt-3 rounded-xl border border-line bg-page p-4 text-sm">
                <p className="font-semibold text-ink">{td("pickup")}</p>
                <p className="mt-0.5 text-secondary">{td("pickupDesc")}</p>
                {order.pickedUpAt && (
                  <p className="mt-2 font-medium text-[#1B7A43]">
                    {t("pickedUpAt", { date: dateTime(order.pickedUpAt) })}
                  </p>
                )}
              </div>
            ) : (
              <div className="mt-3 flex flex-col gap-3 rounded-xl border border-line bg-page p-4 text-sm">
                {order.shippedAt && (
                  <div className="rounded-lg border border-[#BFE3CC] bg-[#E4F3EA] p-3 text-[#1B7A43]">
                    <p className="font-semibold">
                      {t("shippedAt", { date: dateTime(order.shippedAt) })}
                    </p>
                    {order.trackingNumber && (
                      <div className="mt-2 flex flex-wrap items-center justify-between gap-2 rounded-lg bg-white/80 px-3 py-2 text-ink">
                        <div className="min-w-0">
                          <span className="block text-xs text-secondary">{td("trackingNumber")}</span>
                          <span className="font-mono text-sm font-bold break-all">
                            {order.trackingNumber}
                          </span>
                        </div>
                        <button
                          type="button"
                          onClick={copyTrackingNumber}
                          className="shrink-0 rounded-lg border border-[#1B7A43]/30 bg-white px-2.5 py-1 text-xs font-semibold text-[#1B7A43] hover:bg-[#E4F3EA] cursor-pointer"
                        >
                          {copiedTracking ? td("copiedTracking") : td("copyTracking")}
                        </button>
                      </div>
                    )}
                  </div>
                )}

                {isEditingAddress && canEditAddress ? (
                  <form onSubmit={handleSaveAddress} className="flex flex-col gap-3">
                    <p className="font-semibold text-ink">{t("editAddressTitle")}</p>
                    <div className="grid gap-3 sm:grid-cols-2">
                      <div>
                        <label htmlFor="modal-recipient-name" className="block text-xs font-medium text-ink">
                          {td("recipientName")} <span className="text-burgundy">*</span>
                        </label>
                        <input
                          id="modal-recipient-name"
                          type="text"
                          value={recipientName}
                          onChange={(e) => {
                            setRecipientName(e.target.value);
                            setAddressFieldErrors((p) => ({ ...p, recipientName: undefined }));
                          }}
                          maxLength={100}
                          className={`mt-1 h-10 w-full rounded-lg border bg-white px-3 text-sm outline-none ${
                            addressFieldErrors.recipientName
                              ? "border-[#B42318]"
                              : "border-line-strong focus:border-burgundy"
                          }`}
                        />
                        {addressFieldErrors.recipientName && (
                          <p className="mt-1 text-xs text-[#B42318]" role="alert">
                            {td("errors.recipientName")}
                          </p>
                        )}
                      </div>
                      <div>
                        <label htmlFor="modal-recipient-phone" className="block text-xs font-medium text-ink">
                          {td("recipientPhone")} <span className="text-burgundy">*</span>
                        </label>
                        <input
                          id="modal-recipient-phone"
                          type="tel"
                          value={recipientPhone}
                          onChange={(e) => {
                            setRecipientPhone(e.target.value);
                            setAddressFieldErrors((p) => ({ ...p, recipientPhone: undefined }));
                          }}
                          maxLength={15}
                          className={`mt-1 h-10 w-full rounded-lg border bg-white px-3 text-sm outline-none ${
                            addressFieldErrors.recipientPhone
                              ? "border-[#B42318]"
                              : "border-line-strong focus:border-burgundy"
                          }`}
                        />
                        {addressFieldErrors.recipientPhone && (
                          <p className="mt-1 text-xs text-[#B42318]" role="alert">
                            {td("errors.recipientPhone")}
                          </p>
                        )}
                      </div>
                      <div className="sm:col-span-2">
                        <label htmlFor="modal-shipping-address" className="block text-xs font-medium text-ink">
                          {td("shippingAddress")} <span className="text-burgundy">*</span>
                        </label>
                        <textarea
                          id="modal-shipping-address"
                          rows={3}
                          value={shippingAddress}
                          onChange={(e) => {
                            setShippingAddress(e.target.value);
                            setAddressFieldErrors((p) => ({ ...p, shippingAddress: undefined }));
                          }}
                          maxLength={500}
                          className={`mt-1 w-full rounded-lg border bg-white px-3 py-2 text-sm outline-none ${
                            addressFieldErrors.shippingAddress
                              ? "border-[#B42318]"
                              : "border-line-strong focus:border-burgundy"
                          }`}
                        />
                        {addressFieldErrors.shippingAddress && (
                          <p className="mt-1 text-xs text-[#B42318]" role="alert">
                            {td("errors.shippingAddress")}
                          </p>
                        )}
                      </div>
                      <div>
                        <label htmlFor="modal-shipping-postal" className="block text-xs font-medium text-ink">
                          {td("shippingPostalCode")} <span className="text-burgundy">*</span>
                        </label>
                        <input
                          id="modal-shipping-postal"
                          type="text"
                          inputMode="numeric"
                          value={shippingPostalCode}
                          onChange={(e) => {
                            setShippingPostalCode(e.target.value.replace(/\D/g, "").slice(0, 5));
                            setAddressFieldErrors((p) => ({ ...p, shippingPostalCode: undefined }));
                          }}
                          maxLength={5}
                          className={`mt-1 h-10 w-full rounded-lg border bg-white px-3 text-sm outline-none ${
                            addressFieldErrors.shippingPostalCode
                              ? "border-[#B42318]"
                              : "border-line-strong focus:border-burgundy"
                          }`}
                        />
                        {addressFieldErrors.shippingPostalCode && (
                          <p className="mt-1 text-xs text-[#B42318]" role="alert">
                            {td("errors.shippingPostalCode")}
                          </p>
                        )}
                      </div>
                    </div>

                    {addressError && (
                      <p className="rounded-lg bg-[#FCE8E6] px-3 py-2 text-xs text-[#B42318]" role="alert">
                        {t(`addressErrors.${addressError}`)}
                      </p>
                    )}

                    <div className="grid grid-cols-2 gap-2 pt-1">
                      <button
                        type="button"
                        onClick={() => setIsEditingAddress(false)}
                        disabled={isSavingAddress}
                        className="h-10 rounded-lg border border-line bg-white text-sm font-semibold text-secondary hover:bg-surface-sunken cursor-pointer disabled:opacity-50"
                      >
                        {t("cancelEdit")}
                      </button>
                      <button
                        type="submit"
                        disabled={isSavingAddress}
                        className="h-10 rounded-lg bg-burgundy text-sm font-semibold text-white hover:bg-burgundy-hover cursor-pointer disabled:opacity-50"
                      >
                        {isSavingAddress ? t("saving") : t("saveAddress")}
                      </button>
                    </div>
                  </form>
                ) : (
                  <>
                    <div>
                      <p className="font-semibold text-ink">
                        {order.recipientName ?? "—"} · {order.recipientPhone ?? "—"}
                      </p>
                      <p className="mt-1 break-words text-ink-soft">
                        {order.shippingAddress && order.shippingPostalCode
                          ? formatFullShippingAddress({
                              shippingAddress: order.shippingAddress,
                              shippingPostalCode: order.shippingPostalCode,
                            })
                          : order.shippingAddress ?? "—"}
                      </p>
                    </div>
                    {canEditAddress && (
                      <button
                        type="button"
                        onClick={startEditingAddress}
                        className="self-start rounded-lg border border-burgundy bg-white px-3 py-1.5 text-xs font-semibold text-burgundy hover:bg-burgundy-tint cursor-pointer"
                      >
                        {t("editAddress")}
                      </button>
                    )}
                  </>
                )}

                {addressSaved && (
                  <p className="rounded-lg bg-[#E4F3EA] px-3 py-2 text-xs font-medium text-[#1B7A43]" role="status">
                    {t("addressSaved")}
                  </p>
                )}
                {!isEditingAddress && addressError === "alreadyShipped" && (
                  <p className="rounded-lg bg-[#FCE8E6] px-3 py-2 text-xs text-[#B42318]" role="alert">
                    {t("addressErrors.alreadyShipped")}
                  </p>
                )}
              </div>
            )}

            <p className="mt-2 text-xs text-ink-faint">{t("lockedDeliveryHint")}</p>
          </div>

          {/* รายละเอียดสลิป หรือ ฟอร์มแก้ไขข้อมูล/สลิป */}
          <h3 className="mt-6 border-t border-line pt-5 font-heading text-lg font-semibold">
            {isEditing ? t("editTitle") : t("slipTitle")}
          </h3>
          {isEditing && canEditPending ? (
            <form onSubmit={handleSaveEdit} className="mt-3 flex flex-col gap-4">
              <p className="rounded-xl bg-page px-3.5 py-2.5 text-xs leading-relaxed text-secondary">
                {t("editHint")}
              </p>

              <input
                ref={fileInputRef}
                type="file"
                accept=".jpg,.jpeg,.png,.pdf"
                className="hidden"
                onChange={(event) => {
                  handleSelectSlipFile(event.target.files?.[0]);
                  event.target.value = "";
                }}
              />

              <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-line bg-page px-4 py-3">
                <span className="min-w-0 flex-1 truncate text-sm text-secondary">
                  {newSlipFile ? t("selectedNewFile", { name: newSlipFile.name }) : t("keepCurrentSlip")}
                </span>
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  disabled={isSaving}
                  className="shrink-0 rounded-lg border border-burgundy bg-white px-3 py-1.5 text-sm font-semibold text-burgundy hover:bg-burgundy-tint cursor-pointer disabled:opacity-50"
                >
                  {t("changeSlipFile")}
                </button>
              </div>
              {fileError && (
                <p className="text-sm font-medium text-[#B42318]" role="alert">
                  {fileError}
                </p>
              )}

              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <DatePicker
                    key={`date-${slip?.id ?? order.id}`}
                    label={tSlip("date")}
                    name="transferDate"
                    defaultValue={slip ? formatBangkokDateValue(slip.transferredAt) : ""}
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
                <div>
                  <TimePicker
                    key={`time-${slip?.id ?? order.id}`}
                    label={tSlip("time")}
                    name="transferTime"
                    defaultValue={slip ? formatBangkokTimeValue(slip.transferredAt) : ""}
                    error={timeError}
                    onChange={() => setTimeError("")}
                  />
                  {timeError && (
                    <p className="mt-1 text-sm font-medium text-[#B42318]" role="alert">
                      {timeError}
                    </p>
                  )}
                </div>
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <FormField
                  label={tSlip("amount")}
                  type="text"
                  name="amount"
                  defaultValue={slip ? slip.amount.toFixed(2) : order.price.toFixed(2)}
                  required
                />
                <div>
                  <SelectField
                    key={`bank-${slip?.id ?? order.id}`}
                    label={tSlip("bank")}
                    placeholder={tSlip("bankPlaceholder")}
                    options={banks}
                    name="bank"
                    defaultValue={slip?.bankCode ?? ""}
                    error={bankError}
                    onChange={() => setBankError("")}
                  />
                  {bankError && (
                    <p className="mt-1 text-sm font-medium text-[#B42318]" role="alert">
                      {bankError}
                    </p>
                  )}
                </div>
              </div>

              {editError && (
                <p className="rounded-xl bg-[#FCE8E6] px-4 py-3 text-sm text-[#B42318]" role="alert">
                  {t(`editErrors.${editError}`)}
                </p>
              )}

              <div className="grid grid-cols-2 gap-3 pt-1">
                <button
                  type="button"
                  onClick={() => setIsEditing(false)}
                  disabled={isSaving}
                  className="flex h-11 items-center justify-center rounded-xl border border-line bg-white font-semibold text-secondary hover:bg-page cursor-pointer disabled:opacity-50"
                >
                  {t("cancelEdit")}
                </button>
                <button
                  type="submit"
                  disabled={isSaving}
                  className="flex h-11 items-center justify-center rounded-xl bg-burgundy font-semibold text-white hover:bg-burgundy-hover cursor-pointer disabled:opacity-50"
                >
                  {isSaving ? t("saving") : t("saveChanges")}
                </button>
              </div>
            </form>
          ) : slip ? (
            <div className="mt-3 grid gap-4 sm:grid-cols-[1fr_150px]">
              <div>
                <dl className="flex flex-col divide-y divide-line text-sm">
                  {[
                    { label: t("transferredAt"), value: dateTime(slip.transferredAt) },
                    { label: t("amount"), value: baht(slip.amount) },
                    { label: t("bank"), value: bankName(slip.bankCode) },
                    { label: t("submittedAt"), value: dateTime(slip.submittedAt) },
                  ].map((row) => (
                    <div key={row.label} className="flex justify-between gap-4 py-2.5">
                      <dt className="text-secondary">{row.label}</dt>
                      <dd className="min-w-0 text-right font-semibold break-words">{row.value}</dd>
                    </div>
                  ))}
                </dl>
                {/* ยอดที่กรอกไม่ตรงกับยอดที่ต้องชำระ */}
                {slip.amount !== order.price && (
                  <p className="mt-2 rounded-xl bg-[#FFF2D9] p-3 text-sm text-[#9A5B00]">
                    {t("amountMismatch", { amount: tc("baht", { amount: order.price }) })}
                  </p>
                )}
              </div>

              {/* รูปสลิป กดเพื่อเปิดดูเต็ม (PDF แสดงเป็นกล่อง "PDF") */}
              <a
                href={slip.fileUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="group flex flex-col self-start overflow-hidden rounded-xl border border-line transition-colors hover:border-burgundy/40"
              >
                {slip.mimeType.startsWith("image/") ? (
                  // eslint-disable-next-line @next/next/no-img-element -- รูปมาจาก API ที่ต้องล็อกอิน ใช้ next/image ไม่ได้
                  <img src={slip.fileUrl} alt={t("slipImageAlt")} className="h-56 w-full bg-page object-contain sm:h-48" />
                ) : (
                  <div className="flex h-48 items-center justify-center bg-burgundy-tint font-semibold text-burgundy">PDF</div>
                )}
                <span className="border-t border-line px-3 py-2 text-center text-sm font-semibold text-burgundy group-hover:underline">
                  {t("openFile")}
                </span>
              </a>
            </div>
          ) : (
            <p className="mt-3 text-sm text-secondary">{t("noSlip")}</p>
          )}

          {/* สลิปที่เคยส่งก่อนหน้า (กรณีส่งใหม่หลัง "ข้อมูลไม่ถูกต้อง" หรือแก้ไขสลิป) */}
          {!isEditing && olderSlips.length > 0 && (
            <div className="mt-5">
              <h4 className="text-sm font-semibold">{t("history")}</h4>
              <ul className="mt-2 flex flex-col gap-2">
                {olderSlips.map((older) => (
                  <li key={older.id} className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-page px-4 py-2.5 text-sm">
                    <span className="text-secondary">
                      {t("submittedAt")} {dateTime(older.submittedAt)}
                    </span>
                    <a href={older.fileUrl} target="_blank" rel="noopener noreferrer" className="font-semibold text-burgundy hover:underline">
                      {t("openFile")}
                    </a>
                  </li>
                ))}
              </ul>
            </div>
          )}

          {/* ข้อความตามสถานะ (แสดงเมื่อไม่ได้อยู่ในโหมดแก้ไข) */}
          {!isEditing && (
            <>
              <div
                className={`mt-5 flex gap-2 rounded-xl p-4 text-sm ${
                  order.statusCode === "verified"
                    ? "bg-[#E4F3EA] text-[#1B7A43]"
                    : order.statusCode === "rejected"
                      ? "bg-[#FCE8E6] text-[#B42318]"
                      : order.statusCode === "cancelled"
                        ? "bg-surface-sunken text-ink-soft"
                        : "bg-[#EAF1FB] text-[#1F4E99]"
                }`}
              >
                <span aria-hidden="true">ⓘ</span>
                <p>
                  {order.statusCode === "verified" && order.deliveryMethod === "shipping"
                    ? t("statusNote.verifiedShipping")
                    : t(`statusNote.${order.statusCode}`)}
                </p>
              </div>

              {editError === "alreadyVerified" && (
                <p className="mt-3 rounded-xl bg-[#FCE8E6] px-4 py-3 text-sm text-[#B42318]" role="alert">
                  {t("editErrors.alreadyVerified")}
                </p>
              )}

              {/* เหตุผลที่แอดมินปฏิเสธสลิป */}
              {order.statusCode === "rejected" && order.rejectionReason && (
                <div className="mt-3 flex flex-col gap-1 rounded-xl border border-[#F5C2C0] bg-[#FCE8E6] p-4 text-sm text-[#B42318]">
                  <span className="font-semibold">{t("rejectionReasonTitle")}</span>
                  <p className="m-0 break-words whitespace-pre-wrap">{order.rejectionReason}</p>
                </div>
              )}

              {/* รอตรวจสอบ → แก้ไขข้อมูลการโอน / สลิปได้ */}
              {canEditPending && (
                <button
                  type="button"
                  onClick={startEditing}
                  className="mt-4 flex h-12 w-full items-center justify-center rounded-xl border-[1.5px] border-burgundy bg-white font-semibold text-burgundy hover:bg-burgundy-tint cursor-pointer"
                >
                  {t("editSlip")}
                </button>
              )}

              {/* ข้อมูลไม่ถูกต้อง → ส่งสลิปใหม่ */}
              {order.statusCode === "rejected" && (
                <Link
                  href={`/orders/${order.orderNumber}/slip?size=${order.size}&qty=${order.quantity}&delivery=${order.deliveryMethod}`}
                  className="mt-4 flex h-12 items-center justify-center rounded-xl bg-burgundy font-semibold text-white hover:bg-burgundy-hover"
                >
                  {t("resubmit")}
                </Link>
              )}

              {/* ยกเลิกคำสั่งซื้อ (ก่อนแอดมินอนุมัติ) — กดแล้วต้องยืนยันอีกครั้ง */}
              {canCancel &&
                (confirmCancel ? (
                  <div role="alertdialog" aria-labelledby="cancel-title" className="mt-4 rounded-xl border border-[#F5C2C0] bg-[#FCE8E6] p-4">
                    <p id="cancel-title" className="font-heading font-semibold text-[#B42318]">{t("cancelConfirmTitle")}</p>
                    <p className="mt-1 text-sm text-[#912018]">{t("cancelConfirmBody")}</p>
                    <div className="mt-3 flex flex-wrap gap-2">
                      <button
                        type="button"
                        onClick={cancelOrder}
                        disabled={isCancelling}
                        className="h-10 rounded-[10px] bg-[#B42318] px-4 font-heading text-sm font-semibold text-white hover:bg-[#912018] disabled:opacity-60 cursor-pointer"
                      >
                        {isCancelling ? t("cancelling") : t("cancelConfirmYes")}
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmCancel(false)}
                        disabled={isCancelling}
                        className="h-10 rounded-[10px] bg-white px-4 font-heading text-sm font-semibold text-ink-soft hover:text-ink cursor-pointer"
                      >
                        {t("cancelKeep")}
                      </button>
                    </div>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => setConfirmCancel(true)}
                    className="mt-3 w-full py-2 text-center text-sm font-semibold text-[#B42318] underline-offset-4 hover:underline cursor-pointer"
                  >
                    {t("cancelOrder")}
                  </button>
                ))}
              {cancelError && (
                <p className="mt-2 rounded-xl bg-[#FCE8E6] px-4 py-3 text-sm text-[#B42318]" role="alert">
                  {t("cancelError")}
                </p>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
}
