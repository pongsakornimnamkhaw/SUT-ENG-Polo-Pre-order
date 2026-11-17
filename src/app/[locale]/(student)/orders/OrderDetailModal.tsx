"use client";

// Popup สรุปคำสั่งซื้อ — เด้งขึ้นมาตอนกด "ดู" ในหน้าคำสั่งซื้อของฉัน
// รวมสินค้า/ยอดเงิน + รายละเอียดสลิปที่ผู้ใช้กรอกไว้ + รูปสลิป ไว้ในกล่องเดียว

import { useEffect } from "react";
import Image from "next/image";
import { useFormatter, useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import Status from "@/components/Status";
import type { MyOrder } from "@/server/queries/orders";

const TIME_ZONE = "Asia/Bangkok";

export default function OrderDetailModal({ order, onClose }: { order: MyOrder; onClose: () => void }) {
  const t = useTranslations("OrderDetail");
  const tSummary = useTranslations("OrderSummary");
  const tSlip = useTranslations("SlipPage");
  const tPolo = useTranslations("Polo");
  const tc = useTranslations("Common");
  const format = useFormatter();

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
        <div className="mx-auto mt-2 h-1 w-10 shrink-0 rounded-full bg-zinc-300 sm:hidden" aria-hidden="true" />

        {/* หัว popup: หมายเลข + สถานะ + ปุ่มปิด */}
        <div className="flex items-start justify-between gap-3 border-b border-[#E6DDDA] px-4 py-4 sm:gap-4 sm:px-6 sm:py-5">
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
            className="flex size-9 shrink-0 items-center justify-center rounded-full text-secondary hover:bg-[#F7E9EC] hover:text-burgundy cursor-pointer"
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
            <div className="relative size-16 shrink-0 overflow-hidden rounded-xl bg-[#F7E9EC]">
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
            <div className="flex items-baseline justify-between">
              <dt className="font-semibold">{tSummary("total")}</dt>
              <dd className="font-heading text-xl font-semibold text-burgundy">{tc("baht", { amount: order.price })}</dd>
            </div>
          </dl>

          {/* รายละเอียดสลิป */}
          <h3 className="mt-6 border-t border-[#E6DDDA] pt-5 font-heading text-lg font-semibold">{t("slipTitle")}</h3>
          {slip ? (
            <div className="mt-3 grid gap-4 sm:grid-cols-[1fr_150px]">
              <div>
                <dl className="flex flex-col divide-y divide-[#E6DDDA] text-sm">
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
                className="group flex flex-col self-start overflow-hidden rounded-xl border border-[#E6DDDA] transition-colors hover:border-burgundy/40"
              >
                {slip.mimeType.startsWith("image/") ? (
                  // eslint-disable-next-line @next/next/no-img-element -- รูปมาจาก API ที่ต้องล็อกอิน ใช้ next/image ไม่ได้
                  <img src={slip.fileUrl} alt={t("slipImageAlt")} className="h-56 w-full bg-[#FAF7F5] object-contain sm:h-48" />
                ) : (
                  <div className="flex h-48 items-center justify-center bg-[#F7E9EC] font-semibold text-burgundy">PDF</div>
                )}
                <span className="border-t border-[#E6DDDA] px-3 py-2 text-center text-sm font-semibold text-burgundy group-hover:underline">
                  {t("openFile")}
                </span>
              </a>
            </div>
          ) : (
            <p className="mt-3 text-sm text-secondary">{t("noSlip")}</p>
          )}

          {/* สลิปที่เคยส่งก่อนหน้า (กรณีส่งใหม่หลัง "ข้อมูลไม่ถูกต้อง") */}
          {olderSlips.length > 0 && (
            <div className="mt-5">
              <h4 className="text-sm font-semibold">{t("history")}</h4>
              <ul className="mt-2 flex flex-col gap-2">
                {olderSlips.map((older) => (
                  <li key={older.id} className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-[#FAF7F5] px-4 py-2.5 text-sm">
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

          {/* ข้อความตามสถานะ */}
          <div
            className={`mt-5 flex gap-2 rounded-xl p-4 text-sm ${
              order.statusCode === "verified"
                ? "bg-[#E4F3EA] text-[#1B7A43]"
                : order.statusCode === "rejected"
                  ? "bg-[#FCE8E6] text-[#B42318]"
                  : "bg-[#EAF1FB] text-[#1F4E99]"
            }`}
          >
            <span aria-hidden="true">ⓘ</span>
            <p>{t(`statusNote.${order.statusCode}`)}</p>
          </div>

          {/* เหตุผลที่แอดมินปฏิเสธสลิป */}
          {order.statusCode === "rejected" && order.rejectionReason && (
            <div className="mt-3 flex flex-col gap-1 rounded-xl border border-[#F5C2C0] bg-[#FCE8E6] p-4 text-sm text-[#B42318]">
              <span className="font-semibold">{t("rejectionReasonTitle")}</span>
              <p className="m-0 break-words whitespace-pre-wrap">{order.rejectionReason}</p>
            </div>
          )}

          {/* ข้อมูลไม่ถูกต้อง → ส่งสลิปใหม่ */}
          {order.statusCode === "rejected" && (
            <Link
              href={`/orders/${order.orderNumber}/slip?size=${order.size}&qty=${order.quantity}`}
              className="mt-4 flex h-12 items-center justify-center rounded-xl bg-burgundy font-semibold text-white hover:bg-[#6A001A]"
            >
              {t("resubmit")}
            </Link>
          )}
        </div>
      </div>
    </div>
  );
}
