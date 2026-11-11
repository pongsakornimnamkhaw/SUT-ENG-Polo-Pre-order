"use client";

import { useState } from "react";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import OrderCard from "@/components/OrderCard";
import { StatusType } from "@/components/Status";

// ประเภทข้อมูลคำสั่งซื้อจำลองจาก Backend API
export interface OrderItem {
  id: string;
  orderNumber: string;
  status: StatusType;
  statusCode: "pending_review" | "paid" | "ready" | "action_needed";
  itemName: string;
  size: string;
  quantity: number;
  price: number | string;
  currency: string;
  orderDate: string;
  imageSrc?: string;
  actionLabel?: string;
  actionHref?: string;
}

// Array จำลองข้อมูลคำสั่งซื้อที่ส่งมาจาก Backend API
export const MOCK_ORDERS: OrderItem[] = [
  {
    id: "ord-001",
    orderNumber: "ENG-000123",
    status: "Pending",
    statusCode: "pending_review",
    itemName: "เสื้อโปโลสำนักวิชาฯ",
    size: "M",
    quantity: 1,
    price: 350,
    currency: "บาท",
    orderDate: "สั่งเมื่อ 07 พ.ย. 2569 · 14:35",
    actionLabel: "ดู",
    actionHref: "/orders/ENG-000123",
  },
  {
    id: "ord-002",
    orderNumber: "ENG-000124",
    status: "Paid",
    statusCode: "paid",
    itemName: "เสื้อโปโลสำนักวิชาฯ",
    size: "L",
    quantity: 2,
    price: 700,
    currency: "บาท",
    orderDate: "สั่งเมื่อ 06 พ.ย. 2569 · 09:20",
    actionLabel: "ดู",
    actionHref: "/orders/ENG-000124",
  },
  {
    id: "ord-003",
    orderNumber: "ENG-000125",
    status: "Ready",
    statusCode: "ready",
    itemName: "เสื้อโปโลสำนักวิชาฯ",
    size: "XL",
    quantity: 1,
    price: 350,
    currency: "บาท",
    orderDate: "สั่งเมื่อ 01 พ.ย. 2569 · 16:45",
    actionLabel: "รับเสื้อ",
    actionHref: "/orders/ENG-000125",
  },
  {
    id: "ord-004",
    orderNumber: "ENG-000126",
    status: "Rejected",
    statusCode: "action_needed",
    itemName: "เสื้อโปโลสำนักวิชาฯ",
    size: "S",
    quantity: 1,
    price: 350,
    currency: "บาท",
    orderDate: "สั่งเมื่อ 28 ต.ค. 2569 · 11:10",
    actionLabel: "แก้ไข",
    actionHref: "/orders/ENG-000126",
  },
  {
    id: "ord-005",
    orderNumber: "ENG-000127",
    status: "Pending",
    statusCode: "pending_review",
    itemName: "เสื้อโปโลสำนักวิชาฯ",
    size: "2XL",
    quantity: 1,
    price: 370,
    currency: "บาท",
    orderDate: "สั่งเมื่อ 08 พ.ย. 2569 · 18:20",
    actionLabel: "ดู",
    actionHref: "/orders/ENG-000127",
  },
  {
    id: "ord-006",
    orderNumber: "ENG-000128",
    status: "Paid",
    statusCode: "paid",
    itemName: "เสื้อโปโลสำนักวิชาฯ",
    size: "M",
    quantity: 3,
    price: 1050,
    currency: "บาท",
    orderDate: "สั่งเมื่อ 05 พ.ย. 2569 · 13:40",
    actionLabel: "ดู",
    actionHref: "/orders/ENG-000128",
  },
  {
    id: "ord-007",
    orderNumber: "ENG-000129",
    status: "Ready",
    statusCode: "ready",
    itemName: "เสื้อโปโลสำนักวิชาฯ",
    size: "L",
    quantity: 1,
    price: 350,
    currency: "บาท",
    orderDate: "สั่งเมื่อ 30 ต.ค. 2569 · 15:10",
    actionLabel: "รับเสื้อ",
    actionHref: "/orders/ENG-000129",
  },
  {
    id: "ord-008",
    orderNumber: "ENG-000130",
    status: "Paid",
    statusCode: "paid",
    itemName: "เสื้อโปโลสำนักวิชาฯ",
    size: "S",
    quantity: 1,
    price: 350,
    currency: "บาท",
    orderDate: "สั่งเมื่อ 29 ต.ค. 2569 · 20:05",
    actionLabel: "ดู",
    actionHref: "/orders/ENG-000130",
  },
  {
    id: "ord-009",
    orderNumber: "ENG-000131",
    status: "Pending",
    statusCode: "pending_review",
    itemName: "เสื้อโปโลสำนักวิชาฯ",
    size: "XL",
    quantity: 2,
    price: 700,
    currency: "บาท",
    orderDate: "สั่งเมื่อ 27 ต.ค. 2569 · 12:30",
    actionLabel: "ดู",
    actionHref: "/orders/ENG-000131",
  },
  {
    id: "ord-010",
    orderNumber: "ENG-000132",
    status: "Rejected",
    statusCode: "action_needed",
    itemName: "เสื้อโปโลสำนักวิชาฯ",
    size: "3XL",
    quantity: 1,
    price: 390,
    currency: "บาท",
    orderDate: "สั่งเมื่อ 25 ต.ค. 2569 · 17:15",
    actionLabel: "แก้ไข",
    actionHref: "/orders/ENG-000132",
  },
  {
    id: "ord-011",
    orderNumber: "ENG-000133",
    status: "Ready",
    statusCode: "ready",
    itemName: "เสื้อโปโลสำนักวิชาฯ",
    size: "M",
    quantity: 2,
    price: 700,
    currency: "บาท",
    orderDate: "สั่งเมื่อ 24 ต.ค. 2569 · 10:50",
    actionLabel: "รับเสื้อ",
    actionHref: "/orders/ENG-000133",
  },
  {
    id: "ord-012",
    orderNumber: "ENG-000134",
    status: "Paid",
    statusCode: "paid",
    itemName: "เสื้อโปโลสำนักวิชาฯ",
    size: "L",
    quantity: 1,
    price: 350,
    currency: "บาท",
    orderDate: "สั่งเมื่อ 22 ต.ค. 2569 · 14:00",
    actionLabel: "ดู",
    actionHref: "/orders/ENG-000134",
  },
  {
    id: "ord-013",
    orderNumber: "ENG-000135",
    status: "Pending",
    statusCode: "pending_review",
    itemName: "เสื้อโปโลสำนักวิชาฯ",
    size: "S",
    quantity: 2,
    price: 700,
    currency: "บาท",
    orderDate: "สั่งเมื่อ 20 ต.ค. 2569 · 08:45",
    actionLabel: "ดู",
    actionHref: "/orders/ENG-000135",
  },
  {
    id: "ord-014",
    orderNumber: "ENG-000136",
    status: "Ready",
    statusCode: "ready",
    itemName: "เสื้อโปโลสำนักวิชาฯ",
    size: "2XL",
    quantity: 1,
    price: 370,
    currency: "บาท",
    orderDate: "สั่งเมื่อ 18 ต.ค. 2569 · 16:20",
    actionLabel: "รับเสื้อ",
    actionHref: "/orders/ENG-000136",
  },
];

// แท็บสถานะคำสั่งซื้อจาก Figma
const STATUS_TABS = [
  { id: "all", label: "ทั้งหมด" },
  { id: "pending_review", label: "รอตรวจสอบ" },
  { id: "paid", label: "ชำระแล้ว" },
  { id: "ready", label: "พร้อมรับ" },
  { id: "action_needed", label: "ต้องแก้ไข" },
];

// คำสั่งซื้อของฉัน
export default function MyOrdersPage() {
  const [activeStatus, setActiveStatus] = useState("all");

  // คำนวณจำนวนรายการในแต่ละสถานะจาก mock data
  const statusCounts: Record<string, number> = {
    all: MOCK_ORDERS.length,
    pending_review: MOCK_ORDERS.filter((o) => o.statusCode === "pending_review").length,
    paid: MOCK_ORDERS.filter((o) => o.statusCode === "paid").length,
    ready: MOCK_ORDERS.filter((o) => o.statusCode === "ready").length,
    action_needed: MOCK_ORDERS.filter((o) => o.statusCode === "action_needed").length,
  };

  // กรองข้อมูลตามสถานะที่เลือก
  const filteredOrders =
    activeStatus === "all"
      ? MOCK_ORDERS
      : MOCK_ORDERS.filter((order) => order.statusCode === activeStatus);

  return (
    <div className="flex flex-col w-full min-h-screen bg-page">
      <Header />
      <main className="flex flex-col flex-1">
        <div className="w-full max-w-[1440px] px-6 sm:px-10 lg:px-[120px] py-6 lg:py-[32px]">
          <h1 className="font-heading font-semibold text-[34px] leading-[41.6px] text-[#1E1A1B]">
            คำสั่งซื้อของฉัน
          </h1>
          <p className="mt-2 text-[16px] leading-[26.4px] text-[#625B5D]">
            ติดตามสถานะการชำระเงินและการรับเสื้อของคุณ
          </p>
        </div>

        <div className="w-full max-w-[1440px] px-6 sm:px-10 lg:px-[120px]">
          {/* Status Filter Tabs (Figma: padding-top: 24px, gap: 8px) */}
          <div className="flex flex-row items-center gap-[8px] pt-[24px] overflow-x-auto w-full">
            {STATUS_TABS.map((tab) => {
              const isActive = activeStatus === tab.id;
              const count = statusCounts[tab.id] ?? 0;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveStatus(tab.id)}
                  className={`box-border flex flex-row items-center px-[16px] py-[8px] rounded-full text-[14px] leading-[23px] font-sans font-semibold transition-colors duration-150 cursor-pointer whitespace-nowrap shrink-0 ${isActive
                    ? "bg-burgundy text-white border border-transparent shadow-sm"
                    : "bg-white text-[#625B5D] border border-[#E6DDDA] hover:border-burgundy/40"
                    }`}
                >
                  {tab.label} ({count})
                </button>
              );
            })}
          </div>
        </div>

        <div className="flex flex-col xl:flex-row flex-1 w-full max-w-[1440px] px-6 sm:px-10 lg:px-[120px] py-2 lg:py-[24px] gap-6 lg:gap-[32px] items-start">
          {/* กล่องครอบ Order List (กว้างมากกว่าการ์ดเล็กน้อย 848px, สูงพอดี 4 การ์ด 660px, มีขอบมนและเลื่อนได้) */}
          <div className="flex flex-col gap-[16px] w-full max-w-[848px] h-[660px] overflow-y-auto p-[16px] pr-[12px] bg-white border border-[#E6DDDA] rounded-[20px] shadow-sm overscroll-contain shrink-0 [&::-webkit-scrollbar]:w-[6px] [&::-webkit-scrollbar-track]:bg-transparent [&::-webkit-scrollbar-thumb]:bg-[#E6DDDA] [&::-webkit-scrollbar-thumb]:rounded-full hover:[&::-webkit-scrollbar-thumb]:bg-[#800020]/40">
            {filteredOrders.length > 0 ? (
              filteredOrders.map((order) => (
                <OrderCard
                  key={order.id}
                  orderNumber={order.orderNumber}
                  status={order.status}
                  itemDescription={`${order.itemName} · ไซซ์ ${order.size} × ${order.quantity}`}
                  orderDate={order.orderDate}
                  price={order.price}
                  currency={order.currency}
                  imageSrc={order.imageSrc ?? "/FrontPolo.png"}
                  actionLabel={order.actionLabel}
                  actionHref={order.actionHref}
                />
              ))
            ) : (
              <div className="flex flex-col items-center justify-center flex-1 py-16 px-6 text-center">
                <p className="font-sans text-[16px] leading-[26px] text-[#8E8688]">
                  ไม่พบรายการคำสั่งซื้อในหมวดหมู่นี้
                </p>
              </div>
            )}
          </div>

          <div className="flex-1 hidden xl:flex flex-col gap-[16px] w-full max-w-[450px] shrink-0">
            <aside className="box-border flex flex-col items-start p-[28px] gap-[14px] w-full xl:w-[450px] min-h-[215px] bg-[#FFFFFF] border border-[#E6DDDA] rounded-[16px] shadow-sm shrink-0">
              <h2 className="font-heading font-semibold text-[20px] leading-[30px] text-[#1E1A1B] m-0">
                ข้อมูลการรับเสื้อ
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
                  ห้องสำนักวิชาวิศวกรรมศาสตร์ (อาคารวิชาการ1 ชั้น 1)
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
                  จันทร์–ศุกร์ 09:00–16:00 น.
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
                  ให้นำบัตรนักศึกษาหรือหมายเลขคำสั่งซื้อมาแสดง
                </p>
              </div>
            </aside>

            <aside className="box-border flex flex-col flex-1 items-start p-[28px] gap-[20px] w-full xl:w-[450px] min-h-[215px] bg-[#FFFFFF] border border-[#E6DDDA] rounded-[16px] shadow-sm shrink-0">
              <h2 className="font-heading font-semibold text-[20px] leading-[30px] text-[#1E1A1B] m-0">
                ต้องการความช่วยเหลือ?
              </h2>
              <p className="font-sans font-normal text-[15px] leading-[150%] text-[#1E1A1B] m-0">
                <span className="font-sans font-normal text-[20px] leading-[150%] text-[#1E1A1B]">
                  อีเมล: {" "}
                </span>
                <a
                  href="mailto:support@sut.ac.th"
                  className="font-sans font-normal text-[20px] leading-[150%] text-burgundy hover:underline"
                >
                  support@sut.ac.th
                </a>
              </p>
              <span className="font-sans font-normal text-[20px] leading-[150%] text-[#1E1A1B]">
                โทรศัพท์: {" "}
                <a href="tel:+66XXXXXXXX" className="text-burgundy hover:underline">
                  0XXXXXXXXX
                </a>
              </span>
            </aside>
          </div>
        </div>
      </main>
      <Footer />
    </div>
  );
}