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
import { calculateTotal, isValidQuantity, isValidSize, UNIT_PRICE } from "@/lib/pricing";
import { getPaymentQr, type PaymentQrResult } from "@/server/actions/orders";

export default function PaymentPage() {
  // เลขคำสั่งซื้อมาจาก URL เช่น /th/orders/ENG-000123/payment
  const { orderId } = useParams<{ orderId: string }>();

  // ไซซ์/จำนวนมาจากหน้าเลือกไซซ์ เช่น ?size=XL&qty=3 (ถ้าไม่มีหรือค่าแปลก ใช้ M × 1)
  const searchParams = useSearchParams();
  const sizeParam = searchParams.get("size") ?? "";
  const size = isValidSize(sizeParam) ? sizeParam : "M";
  const qtyParam = Number(searchParams.get("qty"));
  const quantity = isValidQuantity(qtyParam) ? qtyParam : 1;

  const t = useTranslations("PaymentPage");
  const tc = useTranslations("Common");
  const [copied, setCopied] = useState(false);
  // ข้อความแจ้งผลหลังกดปุ่ม (ว่าง = ยังไม่ได้กด)
  const [notice, setNotice] = useState("");

  // ผล QR จากเซิร์ฟเวอร์ ผูกกับ key ของเลขคำสั่งซื้อ+ไซซ์+จำนวน ถ้า key ไม่ตรง = กำลังโหลดของชุดใหม่
  const qrKey = `${orderId}-${size}-${quantity}`;
  const [qr, setQr] = useState<{ key: string; result: PaymentQrResult } | null>(null);

  useEffect(() => {
    let cancelled = false;
    getPaymentQr({ size, quantity, orderId })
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
  }, [orderId, size, quantity, qrKey]);

  const qrResult = qr?.key === qrKey ? qr.result : null; // null = กำลังโหลด
  // แสดงยอดเดียวกับที่อยู่ใน QR (มาจากเซิร์ฟเวอร์) ระหว่างโหลดใช้ยอดที่คำนวณเอง
  const total = qrResult?.ok ? qrResult.amount : calculateTotal(quantity);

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
        <div className="mx-auto max-w-[1440px] px-6 lg:px-[120px] py-8">
          <Stepper current={2} />

          <h1 className="mt-8 font-heading text-[28px] sm:text-[34px] font-semibold">
            {t("title")}
          </h1>
          <p className="mt-2 text-secondary">
            {t("subtitle")}
          </p>

          <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1fr)_440px]">
            {/* ฝั่งซ้าย: QR */}
            <div className="flex flex-col items-center rounded-2xl border border-[#E6DDDA] bg-white p-6 sm:p-8 text-center">
              <span className="rounded-md bg-[#1F4E99] px-3 py-1.5 text-sm font-semibold text-white">
                {t("promptpay")}
              </span>

              {/* รูป QR ที่ใส่ยอดตามจำนวนเสื้อ */}
              <div className="mt-4 flex size-[172px] items-center justify-center overflow-hidden rounded-xl border border-[#E6DDDA] bg-white text-sm text-burgundy">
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

              <p className="mt-6 text-sm text-secondary">{t("amountLabel")}</p>
              <p className="font-heading text-4xl font-semibold text-burgundy">
                {tc("baht", { amount: total.toFixed(2) })}
              </p>

              <p className="mt-4 font-medium">
                {t("accountName")}
              </p>
              <p className="mt-1 text-sm text-secondary">{t("reference", { id: orderId })}</p>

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

              <div className="mt-6 flex w-full gap-2 rounded-xl bg-[#FFF4E0] p-4 text-left text-sm text-[#A0581A]">
                <span aria-hidden="true">⚠</span>
                <p>{t("warning")}</p>
              </div>
            </div>

            {/* ฝั่งขวา: สรุป + วิธีชำระ + ปุ่ม */}
            <div className="flex flex-col gap-6">
              {/* สรุปคำสั่งซื้อ */}
              <OrderSummary orderId={orderId} size={size} quantity={quantity} price={UNIT_PRICE} />
              
              {/* ปุ่มย้อนกลับ / ถัดไป */}
              <div className="grid grid-cols-[auto_1fr] gap-3">
                <Link
                  href="/order/size"
                  className="inline-flex items-center justify-center rounded-[12px] border-[1.5px] border-burgundy bg-white px-6 py-[14px] font-semibold text-burgundy hover:bg-burgundy/5"
                >
                  {t("back")}
                </Link>
                <Link
                  href={`/orders/${orderId}/slip?size=${size}&qty=${quantity}`}
                  className="inline-flex items-center justify-center rounded-[12px] bg-burgundy px-6 py-[14px] font-semibold text-white hover:bg-[#6e001c]"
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
