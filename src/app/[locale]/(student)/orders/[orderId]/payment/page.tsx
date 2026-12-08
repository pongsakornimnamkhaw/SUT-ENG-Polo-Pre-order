// ชำระเงินด้วย QR
"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import { useParams, useSearchParams } from "next/navigation";
import { useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import Button from "@/components/Button";
import Stepper from "@/components/Stepper";
import OrderSummary from "@/components/OrderSummary";
import {
  calculateTotal,
  getShippingFee,
  isValidDeliveryMethod,
  isValidQuantity,
  isValidSize,
  UNIT_PRICE,
  type DeliveryMethod,
} from "@/lib/pricing";
import { loadCheckoutDraft } from "@/lib/checkout-draft";
import type { ShippingAddressInput } from "@/lib/shipping";
import {
  getExistingOrderDraft,
  getPaymentQr,
  type PaymentQrResult,
} from "@/server/actions/orders";

export default function PaymentPage() {
  // เลขคำสั่งซื้อมาจาก URL เช่น /th/orders/ENG-000123/payment
  const { orderId } = useParams<{ orderId: string }>();

  // ไซซ์/จำนวน/วิธีจัดส่งมาจากหน้าเลือกไซซ์ เช่น ?size=XL&qty=3&delivery=shipping
  const searchParams = useSearchParams();
  const sizeParam = searchParams.get("size") ?? "";
  const size = isValidSize(sizeParam) ? sizeParam : "M";
  const qtyParam = Number(searchParams.get("qty"));
  const quantity = isValidQuantity(qtyParam) ? qtyParam : 1;
  const deliveryParam = searchParams.get("delivery") ?? "";
  const deliveryMethod: DeliveryMethod = isValidDeliveryMethod(deliveryParam)
    ? deliveryParam
    : "pickup";

  const t = useTranslations("PaymentPage");
  const tc = useTranslations("Common");
  const [copied, setCopied] = useState(false);
  // ข้อความแจ้งผลหลังกดปุ่ม (ว่าง = ยังไม่ได้กด)
  const [notice, setNotice] = useState("");
  const [shippingInfo, setShippingInfo] = useState<ShippingAddressInput | null>(null);

  // ดึงที่อยู่จัดส่งสำหรับแสดงพรีวิวในกล่องสรุป (ไม่ส่ง PII ผ่าน URL)
  useEffect(() => {
    let cancelled = false;
    Promise.resolve()
      .then(async () => {
        const draft = loadCheckoutDraft(orderId);
        if (draft?.shipping) return draft.shipping;
        const existing = await getExistingOrderDraft(orderId);
        return existing?.shipping ?? null;
      })
      .then((info) => {
        if (!cancelled) setShippingInfo(info);
      })
      .catch(() => {
        if (!cancelled) setShippingInfo(null);
      });
    return () => {
      cancelled = true;
    };
  }, [orderId]);

  // ผล QR จากเซิร์ฟเวอร์ ผูกกับ key ของเลขคำสั่งซื้อ+ไซซ์+จำนวน+วิธีจัดส่ง ถ้า key ไม่ตรง = กำลังโหลดของชุดใหม่
  const qrKey = `${orderId}-${size}-${quantity}-${deliveryMethod}`;
  const [qr, setQr] = useState<{ key: string; result: PaymentQrResult } | null>(null);

  useEffect(() => {
    let cancelled = false;
    getPaymentQr({ size, quantity, orderId, deliveryMethod })
      .then((result) => {
        if (!cancelled) setQr({ key: qrKey, result });
      })
      .catch(() => {
        if (!cancelled) setQr({ key: qrKey, result: { ok: false, error: "notConfigured" } });
      });
    // ออกจากหน้า/เปลี่ยนจำนวนก่อนโหลดเสร็จ: ทิ้งผลเก่า
    return () => {
      cancelled = true;
    };
  }, [orderId, size, quantity, deliveryMethod, qrKey]);

  const qrResult = qr?.key === qrKey ? qr.result : null; // null = กำลังโหลด
  // แสดงยอดเดียวกับที่อยู่ใน QR (มาจากเซิร์ฟเวอร์) ระหว่างโหลดใช้ยอดที่คำนวณเอง
  const shippingFee = getShippingFee(deliveryMethod);
  const total = qrResult?.ok
    ? qrResult.amount
    : calculateTotal(quantity, deliveryMethod);

  async function copyReference() {
    try {
      await navigator.clipboard.writeText(orderId);
      setCopied(true);
      setNotice("");
      // 2 วินาทีแล้วเปลี่ยนปุ่มกลับเป็นข้อความเดิม
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setNotice(t("copyFailed", { id: orderId }));
    }
  }

  function saveQr() {
    if (!qrResult?.ok) {
      setNotice(t("qrNotReady"));
      return;
    }
    // ดาวน์โหลดรูป QR เป็นไฟล์ PNG ชื่อตามเลขคำสั่งซื้อ
    const link = document.createElement("a");
    link.href = qrResult.qrDataUrl;
    link.download = `promptpay-${orderId}.png`;
    link.click();
    setNotice("");
  }

  return (
    <div className="flex flex-col min-h-screen bg-page">
      <Header />
      <main className="flex-1">
        <div className="mx-auto max-w-[1280px] px-6 sm:px-10 py-8">
          <Stepper current={2} />

          <h1 className="mt-8 font-heading text-[28px] sm:text-[36px] font-bold leading-[1.2] text-ink">
            {t("title")}
          </h1>
          <p className="mt-2 text-ink-soft">
            {t("subtitle")}
          </p>

          <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1fr)_440px]">
            {/* ฝั่งซ้าย: QR */}
            <div className="flex flex-col items-center rounded-[20px] border border-line bg-white shadow-card p-6 sm:p-10 text-center">
              <span className="rounded-[8px] bg-[#1F4E99] px-3 py-1.5 font-heading text-sm font-semibold tracking-wide text-white">
                {t("promptpay")}
              </span>

              {/* รูป QR ที่ใส่ยอดตามจำนวนเสื้อ */}
              <div className="mt-5 flex size-[200px] items-center justify-center overflow-hidden rounded-[16px] border-2 border-burgundy bg-white p-2 text-sm text-burgundy shadow-[0_0_0_6px_var(--color-burgundy-tint)]">
                {qrResult === null && <span role="status">{t("qrLoading")}</span>}
                {qrResult?.ok === false && <span role="alert" className="px-3">{t("qrError")}</span>}
                {qrResult?.ok && (
                  <Image
                    src={qrResult.qrDataUrl}
                    alt={t("qrAlt", { amount: qrResult.amount.toFixed(2) })}
                    width={172}
                    height={172}
                    unoptimized
                  />
                )}
              </div>

              <p className="mt-8 text-sm text-ink-faint">{t("amountLabel")}</p>
              <p className="mt-1 font-heading text-[40px] font-bold leading-none text-burgundy">
                {tc("baht", { amount: total.toFixed(2) })}
              </p>

              <p className="mt-5 font-heading font-semibold text-ink">
                {t("accountName")}
              </p>
              <p className="mt-1 text-sm text-ink-soft">{t("reference", { id: orderId })}</p>

              <div className="mt-6 flex flex-wrap justify-center gap-3">
                <Button
                  variant="Secondary"
                  label={t("saveQr")}
                  onClick={saveQr}
                  disabled={!qrResult?.ok}
                />
                <Button
                  variant="Ghost"
                  label={copied ? t("copied") : t("copyReference")}
                  onClick={copyReference}
                />
              </div>
              {notice && (
                <p className="mt-3 text-sm text-secondary" role="status">
                  {notice}
                </p>
              )}

              <div className="mt-8 flex w-full gap-2.5 rounded-[12px] border border-[#F3D9A8] bg-[#FFF4E0] p-4 text-left text-sm leading-[1.6] text-[#8A4A12]">
                <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" className="mt-0.5 size-[18px] shrink-0" aria-hidden="true"><path d="M10 3 2 17h16L10 3Z" /><path d="M10 8v4M10 14.5v.01" /></svg>
                <p>{t("warning")}</p>
              </div>
            </div>

            {/* ฝั่งขวา: สรุป + วิธีชำระ + ปุ่ม */}
            <div className="flex flex-col gap-6">
              {/* สรุปคำสั่งซื้อ */}
              <OrderSummary
                orderId={orderId}
                size={size}
                quantity={quantity}
                price={UNIT_PRICE}
                deliveryMethod={deliveryMethod}
                shippingFee={shippingFee}
                shippingInfo={shippingInfo}
              />
              
              {/* ปุ่มย้อนกลับ / ถัดไป */}
              <div className="grid grid-cols-[auto_1fr] gap-3">
                <Link
                  href="/order/size"
                  className="inline-flex items-center justify-center rounded-[10px] border-[1.5px] border-burgundy bg-white px-6 py-[12px] font-heading font-semibold text-burgundy transition-colors hover:bg-burgundy-tint"
                >
                  {t("back")}
                </Link>
                <Link
                  href={`/orders/${orderId}/slip?size=${size}&qty=${quantity}&delivery=${deliveryMethod}`}
                  className="inline-flex items-center justify-center rounded-[10px] bg-burgundy px-6 py-[12px] font-heading font-semibold text-white shadow-[0_8px_18px_-10px_rgba(128,0,32,0.7)] transition-colors hover:bg-burgundy-hover"
                >
                  {t("next")}
                </Link>
              </div>
            </div>
          </div>
        </div>
      </main>
      <Footer />
    </div>
  );
}
