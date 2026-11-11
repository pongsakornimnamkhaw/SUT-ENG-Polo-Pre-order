// ชำระเงินด้วย QR
"use client";

import { useState } from "react";
import { useParams, useSearchParams } from "next/navigation";
import Link from "next/link";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import Button from "@/components/Button";
import Stepper from "@/components/Stepper";
import OrderSummary from "@/components/OrderSummary";

// ราคาต่อตัว (บท Supabase จะดึงข้อมูลคำสั่งซื้อจากฐานข้อมูลตาม orderId แทน)
const price = 350;
const validSizes = ["S", "M", "L", "XL", "2XL", "3XL"];

export default function PaymentPage() {
  // เลขคำสั่งซื้อมาจาก URL เช่น /th/orders/ENG-000123/payment
  const { orderId } = useParams<{ orderId: string }>();

  // ไซซ์/จำนวนมาจากหน้าเลือกไซซ์ เช่น ?size=XL&qty=3 (ถ้าไม่มีหรือค่าแปลก ใช้ M × 1)
  const searchParams = useSearchParams();
  const sizeParam = searchParams.get("size") ?? "";
  const size = validSizes.includes(sizeParam) ? sizeParam : "M";
  const qtyParam = Number(searchParams.get("qty"));
  const quantity = Number.isInteger(qtyParam) && qtyParam >= 1 && qtyParam <= 10 ? qtyParam : 1;
  const total = price * quantity;

  // ข้อความแจ้งผลหลังกดปุ่ม (ว่าง = ยังไม่ได้กด)
  const [copied, setCopied] = useState(false);
  const [notice, setNotice] = useState("");

  async function copyReference() {
    try {
      await navigator.clipboard.writeText(orderId);
      setCopied(true);
      setNotice("");
      // 2 วินาทีแล้วเปลี่ยนปุ่มกลับเป็นข้อความเดิม
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setNotice(`คัดลอกไม่สำเร็จ กรุณาจดเลขอ้างอิง ${orderId} ด้วยตัวเอง`);
    }
  }

  function saveQr() {
    // ยังไม่มีรูป QR จริง (บท Supabase จะสร้าง QR ตามยอดแล้วให้ดาวน์โหลดได้)
    setNotice("ยังไม่มีรูป QR จริงให้บันทึก — ระบบจะเปิดให้บันทึกเมื่อสร้าง QR จริงแล้ว");
  }

  return (
    <div className="flex flex-col min-h-screen bg-page">
      <Header />
      <main className="flex-1">
        <div className="mx-auto max-w-[1440px] px-6 lg:px-[120px] py-8">
          <Stepper current={2} />

          <h1 className="mt-8 font-heading text-[28px] sm:text-[34px] font-semibold">
            สแกน QR เพื่อชำระเงิน
          </h1>
          <p className="mt-2 text-secondary">
            ชำระด้วยแอปธนาคารใดก็ได้ผ่านพร้อมเพย์ แล้วบันทึกสลิปไว้สำหรับขั้นตอนถัดไป
          </p>

          <div className="mt-6 grid gap-6 lg:grid-cols-[1fr_440px]">
            {/* ฝั่งซ้าย: QR */}
            <div className="flex flex-col items-center rounded-2xl border border-[#E6DDDA] bg-white p-6 sm:p-8 text-center">
              <span className="rounded-md bg-[#1F4E99] px-3 py-1.5 text-sm font-semibold text-white">
                พร้อมเพย์ · PromptPay
              </span>

              {/* ที่วางรูป QR (บท Supabase จะสร้าง QR จริงตามยอดของแต่ละคำสั่งซื้อ) */}
              <div className="mt-4 flex size-[172px] items-center justify-center rounded-xl border border-[#E6DDDA] bg-[#F7E9EC] text-sm text-burgundy">
                QR พร้อมเพย์
                <br />
                (วางรูปจริงที่นี่)
              </div>

              <p className="mt-6 text-sm text-secondary">ยอดชำระ</p>
              <p className="font-heading text-4xl font-semibold text-burgundy">
                {total.toFixed(2)} บาท
              </p>

              <p className="mt-4 font-medium">
                ชื่อบัญชี: สำนักวิชาวิศวกรรมศาสตร์ มทส. (ตัวอย่าง)
              </p>
              <p className="mt-1 text-sm text-secondary">เลขอ้างอิง {orderId}</p>

              <div className="mt-6 flex flex-wrap justify-center gap-3">
                <Button variant="Secondary" label="บันทึกรูป QR" onClick={saveQr} />
                <Button
                  variant="Ghost"
                  label={copied ? "คัดลอกแล้ว ✓" : "คัดลอกเลขอ้างอิง"}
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
                <p>
                  QR นี้เป็นภาพตัวอย่างสำหรับงานออกแบบ ห้ามใช้ชำระเงินจริง — ระบบจริงจะสร้าง QR
                  ตามยอดของแต่ละคำสั่งซื้อ
                </p>
              </div>
            </div>

            {/* ฝั่งขวา: สรุป + วิธีชำระ + ปุ่ม */}
            <div className="flex flex-col gap-6">
              {/* สรุปคำสั่งซื้อ */}
              <OrderSummary orderId={orderId} size={size} quantity={quantity} price={price} />
              
              {/* ปุ่มย้อนกลับ / ถัดไป */}
              <div className="grid grid-cols-[auto_1fr] gap-3">
                <Link
                  href="/th/order/size"
                  className="inline-flex items-center justify-center rounded-[12px] border-[1.5px] border-burgundy bg-white px-6 py-[14px] font-semibold text-burgundy hover:bg-burgundy/5"
                >
                  ย้อนกลับ
                </Link>
                <Link
                  href={`/th/orders/${orderId}/slip?size=${size}&qty=${quantity}`}
                  className="inline-flex items-center justify-center rounded-[12px] bg-burgundy px-6 py-[14px] font-semibold text-white hover:bg-[#6e001c]"
                >
                  ถัดไป: อัปโหลดสลิป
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
