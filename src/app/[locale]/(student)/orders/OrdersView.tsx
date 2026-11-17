"use client";

// หน้าตาของหน้า "คำสั่งซื้อของฉัน" — ข้อมูลส่งมาจาก page.tsx ที่ดึงจากฐานข้อมูลบนเซิร์ฟเวอร์

import { useState } from "react";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import OrderCard from "@/components/OrderCard";
import { useFormatter, useTranslations } from "next-intl";
import type { MyOrder } from "@/server/queries/orders";
import OrderDetailModal from "./OrderDetailModal";

// แท็บสถานะคำสั่งซื้อจาก Figma
// ข้อความของแต่ละแท็บอยู่ใน messages ที่ OrdersPage.tabs.<id>
const STATUS_TABS = ["all", "pending", "verified", "rejected"] as const;

// คำสั่งซื้อของฉัน
export default function OrdersView({ orders }: { orders: MyOrder[] }) {
  const t = useTranslations("OrdersPage");
  const tPolo = useTranslations("Polo");
  // ตัวจัดรูปแบบวันที่ตามภาษา (ไทย: 12 พ.ย. 2569 · 14:35 / อังกฤษ: Nov 12, 2026, 2:35 PM)
  const format = useFormatter();
  const [activeStatus, setActiveStatus] = useState("all");
  // รหัสคำสั่งซื้อที่กดดูอยู่ (null = ปิด popup) — เก็บเป็น id เพื่อให้อัปเดตข้อมูลล่าสุดหลัง router.refresh() ทันที
  const [selectedOrderId, setSelectedOrderId] = useState<string | null>(null);
  const selectedOrder = orders.find((order) => order.id === selectedOrderId) ?? null;

  // คำนวณจำนวนรายการในแต่ละสถานะ
  const statusCounts: Record<string, number> = {
    all: orders.length,
    pending: orders.filter((o) => o.statusCode === "pending").length,
    verified: orders.filter((o) => o.statusCode === "verified").length,
    rejected: orders.filter((o) => o.statusCode === "rejected").length,
  };

  // กรองข้อมูลตามสถานะที่เลือก
  const filteredOrders =
    activeStatus === "all"
      ? orders
      : orders.filter((order) => order.statusCode === activeStatus);

  return (
    <div className="flex flex-col w-full min-h-screen bg-page">
      <Header />
      <main className="flex flex-col flex-1">
        <div className="w-full max-w-[1440px] mx-auto px-6 sm:px-10 lg:px-[120px] pt-6 lg:pt-[32px]">
          <div className="pb-6 border-b border-[#E6DDDA]">
            <h1 className="font-heading font-semibold text-[28px] sm:text-[34px] leading-[1.25] text-[#1E1A1B]">
              {t("title")}
            </h1>
            <p className="mt-2 text-[16px] leading-[26.4px] text-[#625B5D]">
              {t("subtitle")}
            </p>
          </div>
        </div>

        <div className="w-full max-w-[1440px] mx-auto px-6 sm:px-10 lg:px-[120px]">
          {/* Status Filter Tabs (Figma: padding-top: 24px, gap: 8px) */}
          <div className="flex flex-row items-center gap-[8px] pt-[16px] sm:pt-[24px] pb-1 overflow-x-auto w-full">
            {STATUS_TABS.map((tabId) => {
              const isActive = activeStatus === tabId;
              const count = statusCounts[tabId] ?? 0;
              return (
                <button
                  key={tabId}
                  type="button"
                  onClick={() => setActiveStatus(tabId)}
                  className={`box-border flex flex-row items-center px-[16px] py-[8px] rounded-full text-[14px] leading-[23px] font-sans font-semibold transition-colors duration-150 cursor-pointer whitespace-nowrap shrink-0 ${isActive
                    ? "bg-burgundy text-white border border-transparent shadow-sm"
                    : "bg-white text-[#625B5D] border border-[#E6DDDA] hover:border-burgundy/40"
                    }`}
                >
                  {t(`tabs.${tabId}`)} ({count})
                </button>
              );
            })}
          </div>
        </div>

        <div className="flex flex-col xl:flex-row w-full max-w-[1440px] mx-auto px-6 sm:px-10 lg:px-[120px] pt-4 pb-10 lg:py-[24px] gap-6 lg:gap-[32px] items-stretch">
          {/* กล่องครอบ Order List
              - มือถือ/แท็บเล็ต: สูงตามเนื้อหา (สูงสุด 660px)
              - จอ xl: ตัวครอบ (relative) ไม่มีความสูงของตัวเอง ความสูงแถวจึงมาจากคอลัมน์ขวา
                แล้วกล่องรายการ (absolute inset-0) ย่อให้สูงเท่าคอลัมน์ขวาพอดี รายการเกินก็เลื่อนดูในกล่อง */}
          <div className="relative w-full xl:flex-1 min-w-0">
            {/* กล่องนอก = ขอบ/มุมโค้ง/ระยะขอบ, กล่องใน = ส่วนที่เลื่อน
              แถบเลื่อนจึงอยู่ด้านในกล่อง ห่างจากขอบขวาและไม่ทับมุมโค้งบน-ล่าง */}
            <div className="xl:absolute xl:inset-0 flex flex-col w-full min-h-[240px] max-h-[660px] xl:min-h-0 xl:max-h-none py-[12px] sm:py-[16px] pr-[6px] bg-white border border-[#E6DDDA] rounded-[20px] shadow-sm overflow-hidden">
              <div className="flex flex-col gap-[16px] flex-1 min-h-0 overflow-y-auto overscroll-contain pl-[12px] sm:pl-[16px] pr-[6px] sm:pr-[10px] [&::-webkit-scrollbar]:w-[6px] [&::-webkit-scrollbar-track]:bg-transparent [&::-webkit-scrollbar-thumb]:bg-[#E6DDDA] [&::-webkit-scrollbar-thumb]:rounded-full hover:[&::-webkit-scrollbar-thumb]:bg-[#800020]/40">
                {filteredOrders.length > 0 ? (
                  filteredOrders.map((order) => (
                    <OrderCard
                      key={order.id}
                      // ห้ามหดตัวในกล่องที่เลื่อนได้ — บนมือถือการ์ดสูงกว่า 145px ถ้าหดเนื้อหาจะล้นออกนอกการ์ด
                      className="shrink-0"
                      orderNumber={order.orderNumber}
                      status={order.statusCode}
                      rejectionReason={order.statusCode === "rejected" ? order.rejectionReason : null}
                      itemDescription={t("itemDescription", {
                        item: tPolo("name"),
                        size: order.size,
                        quantity: order.quantity,
                      })}
                      orderDate={t("orderedAt", {
                        date: format.dateTime(new Date(order.orderedAt), {
                          day: "2-digit",
                          month: "short",
                          year: "numeric",
                          hour: "2-digit",
                          minute: "2-digit",
                        }),
                      })}
                      price={order.price}
                      currency={t("currency")}
                      imageSrc="/FrontPolo.png"
                      onClick={() => setSelectedOrderId(order.id)}
                      // ข้อมูลไม่ถูกต้อง → ไปส่งสลิปใหม่, สถานะอื่น → เปิด popup สรุปคำสั่งซื้อ
                      actionLabel={order.statusCode === "rejected" ? t("resubmit") : t("view")}
                      actionHref={
                        order.statusCode === "rejected"
                          ? `/orders/${order.orderNumber}/slip?size=${order.size}&qty=${order.quantity}`
                          : undefined
                      }
                      onActionClick={order.statusCode === "rejected" ? undefined : () => setSelectedOrderId(order.id)}
                    />
                  ))
                ) : (
                  <div className="flex flex-col items-center justify-center flex-1 py-16 px-6 text-center">
                    <p className="font-sans text-[16px] leading-[26px] text-[#8E8688]">
                      {t("empty")}
                    </p>
                  </div>
                )}
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 xl:flex xl:flex-col gap-[16px] w-full xl:w-[380px] 2xl:w-[450px] shrink-0">
            <aside className="box-border flex flex-col items-start p-[20px] sm:p-[28px] gap-[14px] w-full min-h-[215px] bg-[#FFFFFF] border border-[#E6DDDA] rounded-[16px] shadow-sm shrink-0">
              <h2 className="font-heading font-semibold text-[20px] leading-[30px] text-[#1E1A1B] m-0">
                {t("pickupTitle")}
              </h2>

              <div className="flex flex-row items-start p-0 gap-[10px] w-full self-stretch">
                <svg
                  width="20"
                  height="20"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="#800020"
                  strokeWidth="1.8"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  className="w-[20px] h-[20px] shrink-0 mt-[2px]"
                  aria-hidden="true"
                >
                  <path d="M20 10c0 4.993-5.539 10.193-7.399 11.799a1 1 0 0 1-1.202 0C9.539 20.193 4 14.993 4 10a8 8 0 0 1 16 0" />
                  <circle cx="12" cy="10" r="3" />
                </svg>
                <p className="font-sans font-normal text-[15px] leading-[150%] text-[#1E1A1B] flex-1 m-0">
                  {t("pickupPlace")}
                </p>
              </div>

              <div className="flex flex-row items-start p-0 gap-[10px] w-full self-stretch">
                <svg
                  width="20"
                  height="20"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="#800020"
                  strokeWidth="1.8"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  className="w-[20px] h-[20px] shrink-0 mt-[2px]"
                  aria-hidden="true"
                >
                  <circle cx="12" cy="12" r="9" />
                  <polyline points="12 6 12 12 15 14" />
                </svg>
                <p className="font-sans font-normal text-[15px] leading-[150%] text-[#1E1A1B] flex-1 m-0">
                  {t("pickupHours")}
                </p>
              </div>

              {/* แถวที่ 3: ข้อกำหนด/สิ่งที่ต้องนำมา (Info Icon) */}
              <div className="flex flex-row items-start p-0 w-full self-stretch gap-[10px]">
                <svg
                  width="20"
                  height="20"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="#800020"
                  strokeWidth="1.8"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  className="w-[20px] h-[20px] shrink-0 mt-[2px]"
                  aria-hidden="true"
                >
                  <circle cx="12" cy="12" r="9" />
                  <line x1="12" y1="8" x2="12" y2="8.01" strokeWidth="2.2" />
                  <line x1="12" y1="12" x2="12" y2="16" />
                </svg>
                <p className="font-sans font-normal text-[15px] leading-[150%] text-[#1E1A1B] flex-1 m-0">
                  {t("pickupBring")}
                </p>
              </div>
            </aside>

            <aside className="box-border flex flex-col xl:flex-1 items-start p-[20px] sm:p-[28px] gap-[20px] w-full min-h-[215px] bg-[#FFFFFF] border border-[#E6DDDA] rounded-[16px] shadow-sm">
              <h2 className="font-heading font-semibold text-[20px] leading-[30px] text-[#1E1A1B] m-0">
                {t("helpTitle")}
              </h2>
              <p className="font-sans font-normal text-[15px] leading-[150%] text-[#1E1A1B] m-0">
                <span className="font-sans font-normal text-[17px] sm:text-[20px] leading-[150%] text-[#1E1A1B]">
                  {t("email")}{" "}
                </span>
                <a
                  href="mailto:pranitta@sut.ac.th"
                  className="font-sans font-normal text-[17px] sm:text-[20px] leading-[100%] text-burgundy hover:underline break-all"
                >
                  pranitta@sut.ac.th
                </a>
              </p>
              <span className="font-sans font-normal text-[17px] sm:text-[20px] leading-[100%] text-[#1E1A1B]">
                {t("phone")}{" "}
                <a href="tel:+66044223735" className="text-burgundy hover:underline">
                  044 223735
                </a>
              </span>

              <p className="font-sans font-normal text-[15px] sm:text-[20px] leading-[120%] text-secondary m-0">
                {t("contactPerson")}
              </p> 

            </aside>
          </div>
        </div>
      </main>
      <Footer />

      {selectedOrder && <OrderDetailModal order={selectedOrder} onClose={() => setSelectedOrderId(null)} />}
    </div>
  );
}