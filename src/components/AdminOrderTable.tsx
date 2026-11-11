"use client";

import React, { useState, useMemo } from "react";

export type AdminOrderStatus = "pending" | "paid" | "ready" | "rejected";

export interface AdminOrderRecord {
  id: string;
  orderNumber: string;
  studentName: string;
  studentId: string;
  sizeText: string;
  amount: number | string;
  enteredAmount?: number | string;
  transferDateTime?: string;
  bankName?: string;
  isAmountMatched?: boolean;
  hasSlip?: boolean;
  slipUrl?: string;
  status: AdminOrderStatus;
  statusLabel?: string;
  isHighlighted?: boolean;
}

export interface AdminOrderTableProps {
  /** รายการคำสั่งซื้อที่ส่งมาจาก API (หากไม่ระบุจะใช้ Default Mock 30 รายการ) */
  orders?: AdminOrderRecord[];

  /** รหัสคำสั่งซื้อที่ถูกเลือกอยู่ (สำหรับไฮไลต์แถวที่เลือก) */
  selectedOrderId?: string;

  /** จำนวนรายการต่อหน้า (Figma ออกแบบไว้ 6 รายการต่อหน้า) */
  pageSize?: number;

  /** Callbacks เมื่อกดเลือกแถวหรือเปลี่ยนหน้า */
  onSelectOrder?: (order: AdminOrderRecord) => void;
  onViewDetails?: (order: AdminOrderRecord) => void;
  onViewSlip?: (order: AdminOrderRecord) => void;
  onPageChange?: (page: number) => void;
  onStatusFilterChange?: (status: string) => void;

  /** คลาส CSS เพิ่มเติม */
  className?: string;
}

// ข้อมูลจำลองทั้งหมด 30 รายการ: รอตรวจสอบ 17 รายการ, ตรวจสอบแล้ว 13 รายการ (ชำระแล้ว 8, พร้อมรับ 3, ปฏิเสธ 2)
export const DEFAULT_MOCK_ADMIN_ORDERS: AdminOrderRecord[] = [
  // --- กลุ่มที่ 1: รอตรวจสอบ (Pending) 17 รายการ ---
  {
    id: "ord-001",
    orderNumber: "ENG-000123",
    studentName: "สมชาย ใจดี",
    studentId: "B6512345",
    sizeText: "M×1",
    amount: "350",
    enteredAmount: "350",
    transferDateTime: "07/11/2569 14:32",
    bankName: "กสิกรไทย",
    isAmountMatched: true,
    hasSlip: true,
    status: "pending",
    statusLabel: "รอตรวจ",
    isHighlighted: true,
  },
  {
    id: "ord-002",
    orderNumber: "ENG-000122",
    studentName: "กมลชนก แสงทอง",
    studentId: "B6609871",
    sizeText: "S×2",
    amount: "700",
    enteredAmount: "700",
    transferDateTime: "07/11/2569 13:18",
    bankName: "ไทยพาณิชย์",
    isAmountMatched: true,
    hasSlip: true,
    status: "pending",
    statusLabel: "รอตรวจ",
  },
  {
    id: "ord-003",
    orderNumber: "ENG-000121",
    studentName: "ธนพล วงศ์ใหญ่",
    studentId: "B6403312",
    sizeText: "XL×1",
    amount: "350",
    enteredAmount: "350",
    transferDateTime: "07/11/2569 11:05",
    bankName: "กรุงไทย",
    isAmountMatched: true,
    hasSlip: true,
    status: "pending",
    statusLabel: "รอตรวจ",
  },
  {
    id: "ord-004",
    orderNumber: "ENG-000120",
    studentName: "วรเมธ ศิริวัฒน์",
    studentId: "B6520119",
    sizeText: "L×2",
    amount: "700",
    enteredAmount: "650",
    transferDateTime: "06/11/2569 20:45",
    bankName: "กรุงเทพ",
    isAmountMatched: false,
    hasSlip: true,
    status: "pending",
    statusLabel: "รอตรวจ",
  },
  {
    id: "ord-005",
    orderNumber: "ENG-000118",
    studentName: "ชลธิชา มั่นคง",
    studentId: "B6615432",
    sizeText: "M×1",
    amount: "350",
    enteredAmount: "350",
    transferDateTime: "06/11/2569 17:12",
    bankName: "กสิกรไทย",
    isAmountMatched: true,
    hasSlip: true,
    status: "pending",
    statusLabel: "รอตรวจ",
  },
  {
    id: "ord-006",
    orderNumber: "ENG-000117",
    studentName: "กิตติศักดิ์ บุญช่วย",
    studentId: "B6408765",
    sizeText: "2XL×1",
    amount: "370",
    enteredAmount: "370",
    transferDateTime: "06/11/2569 15:30",
    bankName: "กรุงศรี",
    isAmountMatched: true,
    hasSlip: true,
    status: "pending",
    statusLabel: "รอตรวจ",
  },
  {
    id: "ord-007",
    orderNumber: "ENG-000116",
    studentName: "นภัสสร รักษ์ดี",
    studentId: "B6504321",
    sizeText: "S×1",
    amount: "350",
    hasSlip: true,
    status: "pending",
    statusLabel: "รอตรวจ",
  },
  {
    id: "ord-008",
    orderNumber: "ENG-000115",
    studentName: "ศุภกร แก้ววิเชียร",
    studentId: "B6623456",
    sizeText: "3XL×1",
    amount: "390",
    hasSlip: true,
    status: "pending",
    statusLabel: "รอตรวจ",
  },
  {
    id: "ord-009",
    orderNumber: "ENG-000114",
    studentName: "พิมพาพร ยอดรักษ์",
    studentId: "B6311223",
    sizeText: "M×2",
    amount: "700",
    hasSlip: true,
    status: "pending",
    statusLabel: "รอตรวจ",
  },
  {
    id: "ord-010",
    orderNumber: "ENG-000113",
    studentName: "ธีรพงศ์ สุขประเสริฐ",
    studentId: "B6509988",
    sizeText: "L×1",
    amount: "350",
    hasSlip: true,
    status: "pending",
    statusLabel: "รอตรวจ",
  },
  {
    id: "ord-011",
    orderNumber: "ENG-000112",
    studentName: "กมลรัตน์ จินดามณี",
    studentId: "B6605544",
    sizeText: "S×1",
    amount: "350",
    hasSlip: true,
    status: "pending",
    statusLabel: "รอตรวจ",
  },
  {
    id: "ord-012",
    orderNumber: "ENG-000111",
    studentName: "เอกชัย สุวรรณ",
    studentId: "B6412390",
    sizeText: "XL×2",
    amount: "700",
    hasSlip: true,
    status: "pending",
    statusLabel: "รอตรวจ",
  },
  {
    id: "ord-013",
    orderNumber: "ENG-000110",
    studentName: "อนันต์ ศรีสุขสวัสดิ์",
    studentId: "B6503344",
    sizeText: "M×1",
    amount: "350",
    hasSlip: true,
    status: "pending",
    statusLabel: "รอตรวจ",
  },
  {
    id: "ord-014",
    orderNumber: "ENG-000109",
    studentName: "สุรีย์พร แสงจันทร์",
    studentId: "B6619988",
    sizeText: "L×1",
    amount: "350",
    hasSlip: true,
    status: "pending",
    statusLabel: "รอตรวจ",
  },
  {
    id: "ord-015",
    orderNumber: "ENG-000108",
    studentName: "วีรศักดิ์ มีสุข",
    studentId: "B6421100",
    sizeText: "2XL×2",
    amount: "740",
    hasSlip: true,
    status: "pending",
    statusLabel: "รอตรวจ",
  },
  {
    id: "ord-016",
    orderNumber: "ENG-000107",
    studentName: "กานดา สว่างวงศ์",
    studentId: "B6517766",
    sizeText: "S×2",
    amount: "700",
    hasSlip: true,
    status: "pending",
    statusLabel: "รอตรวจ",
  },
  {
    id: "ord-017",
    orderNumber: "ENG-000106",
    studentName: "จิรวัฒน์ บรรจงกิจ",
    studentId: "B6601122",
    sizeText: "XL×1",
    amount: "350",
    hasSlip: true,
    status: "pending",
    statusLabel: "รอตรวจ",
  },

  // --- กลุ่มที่ 2: ตรวจสอบแล้ว (Verified) 13 รายการ ---
  // 2.1 ชำระแล้ว (Paid) 8 รายการ
  {
    id: "ord-018",
    orderNumber: "ENG-000119",
    studentName: "ปวีณา ศรีสุข",
    studentId: "B6511120",
    sizeText: "L×1",
    amount: "350",
    hasSlip: true,
    status: "paid",
    statusLabel: "ชำระแล้ว",
  },
  {
    id: "ord-019",
    orderNumber: "ENG-000105",
    studentName: "พงศ์ศธร สมหมาย",
    studentId: "B6508821",
    sizeText: "M×1",
    amount: "350",
    hasSlip: true,
    status: "paid",
    statusLabel: "ชำระแล้ว",
  },
  {
    id: "ord-020",
    orderNumber: "ENG-000104",
    studentName: "นริศรา เพิ่มพูน",
    studentId: "B6612233",
    sizeText: "S×1",
    amount: "350",
    hasSlip: true,
    status: "paid",
    statusLabel: "ชำระแล้ว",
  },
  {
    id: "ord-021",
    orderNumber: "ENG-000103",
    studentName: "ภูริทัต มงคล",
    studentId: "B6409911",
    sizeText: "2XL×1",
    amount: "370",
    hasSlip: true,
    status: "paid",
    statusLabel: "ชำระแล้ว",
  },
  {
    id: "ord-022",
    orderNumber: "ENG-000102",
    studentName: "สุนิสา เกิดผล",
    studentId: "B6514455",
    sizeText: "L×2",
    amount: "700",
    hasSlip: true,
    status: "paid",
    statusLabel: "ชำระแล้ว",
  },
  {
    id: "ord-023",
    orderNumber: "ENG-000101",
    studentName: "อภิสิทธิ์ เจริญพร",
    studentId: "B6607788",
    sizeText: "M×1",
    amount: "350",
    hasSlip: true,
    status: "paid",
    statusLabel: "ชำระแล้ว",
  },
  {
    id: "ord-024",
    orderNumber: "ENG-000100",
    studentName: "ดวงใจ รักสงบ",
    studentId: "B6415566",
    sizeText: "S×2",
    amount: "700",
    hasSlip: true,
    status: "paid",
    statusLabel: "ชำระแล้ว",
  },
  {
    id: "ord-025",
    orderNumber: "ENG-000099",
    studentName: "ชัยวัฒน์ อัศวเดช",
    studentId: "B6506677",
    sizeText: "XL×1",
    amount: "350",
    hasSlip: true,
    status: "paid",
    statusLabel: "ชำระแล้ว",
  },

  // 2.2 พร้อมรับ (Ready) 3 รายการ
  {
    id: "ord-026",
    orderNumber: "ENG-000098",
    studentName: "ณัฐวุฒิ ทองดี",
    studentId: "B6302245",
    sizeText: "XL×1",
    amount: "350",
    hasSlip: true,
    status: "ready",
    statusLabel: "พร้อมรับ",
  },
  {
    id: "ord-027",
    orderNumber: "ENG-000097",
    studentName: "สุดารัตน์ พรหมมา",
    studentId: "B6401199",
    sizeText: "M×1",
    amount: "350",
    hasSlip: true,
    status: "ready",
    statusLabel: "พร้อมรับ",
  },
  {
    id: "ord-028",
    orderNumber: "ENG-000096",
    studentName: "เกียรติศักดิ์ เสนา",
    studentId: "B6523311",
    sizeText: "L×1",
    amount: "350",
    hasSlip: true,
    status: "ready",
    statusLabel: "พร้อมรับ",
  },

  // 2.3 ปฏิเสธ (Rejected) 2 รายการ
  {
    id: "ord-029",
    orderNumber: "ENG-000087",
    studentName: "อรอุมา ใจงาม",
    studentId: "B6610045",
    sizeText: "S×1",
    amount: "350",
    hasSlip: true,
    status: "rejected",
    statusLabel: "ปฏิเสธ",
  },
  {
    id: "ord-030",
    orderNumber: "ENG-000086",
    studentName: "ธนดล เจริญสุข",
    studentId: "B6502211",
    sizeText: "M×1",
    amount: "350",
    hasSlip: true,
    status: "rejected",
    statusLabel: "ปฏิเสธ",
  },
];

/**
 * ป้าย Status Badge ตามสเปก Figma:
 * - รอตรวจ: BG #FFF2D9, Dot & Text #9A5B00
 * - ชำระแล้ว: BG #E6EEFA, Dot & Text #1F4F99
 * - พร้อมรับ: BG #E4F3EA, Dot & Text #1B7A43
 * - ปฏิเสธ: BG #FCE8E6, Dot & Text #B42318
 */
function StatusBadge({ status, label }: { status: AdminOrderStatus; label?: string }) {
  const configs: Record<AdminOrderStatus, { bg: string; color: string; defaultLabel: string }> = {
    pending: { bg: "bg-[#FFF2D9]", color: "text-[#9A5B00]", defaultLabel: "รอตรวจ" },
    paid: { bg: "bg-[#E6EEFA]", color: "text-[#1F4F99]", defaultLabel: "ชำระแล้ว" },
    ready: { bg: "bg-[#E4F3EA]", color: "text-[#1B7A43]", defaultLabel: "พร้อมรับ" },
    rejected: { bg: "bg-[#FCE8E6]", color: "text-[#B42318]", defaultLabel: "ปฏิเสธ" },
  };

  const config = configs[status] || configs.pending;

  return (
    <div
      className={`box-border inline-flex flex-row items-center px-[12px] py-[5px] gap-[6px] h-[31px] rounded-full shrink-0 select-none ${config.bg}`}
    >
      <span
        className="w-[8px] h-[8px] rounded-full shrink-0"
        style={{
          backgroundColor:
            status === "pending"
              ? "#9A5B00"
              : status === "paid"
                ? "#1F4F99"
                : status === "ready"
                  ? "#1B7A43"
                  : "#B42318",
        }}
        aria-hidden="true"
      />
      <span className={`font-sans font-semibold text-[13px] leading-[21px] whitespace-nowrap ${config.color}`}>
        {label || config.defaultLabel}
      </span>
    </div>
  );
}

/**
 * AdminOrderTable Component
 * ตารางจัดการคำสั่งซื้อและตรวจสลิปจาก Figma:
 * - Container: Width 771px (w-full max-w-[771px] หรือขยายตามหน้าจอ), Min-Height 576px, Radius 16px, BG #FFFFFF, Border 1px #E6DDDA
 * - Filter Tabs (Height 65px, Padding 16px 20px, Gap 8px)
 * - Table Header (Height 40px, Padding 10px 20px, Gap 12px, BG #F3EEEC)
 * - Table Rows (Height 68px, Padding 12px 20px, Gap 12px, Border-top 1px #E6DDDA)
 * - Pagination Footer (Height 61px, Padding 14px 20px, Border-top 1px #E6DDDA)
 */
export default function AdminOrderTable({
  orders = DEFAULT_MOCK_ADMIN_ORDERS,
  selectedOrderId,
  onSelectOrder,
  onStatusFilterChange,
  className = "",
}: AdminOrderTableProps) {
  const [internalSelectedId, setInternalSelectedId] = useState<string | undefined>(
    orders[0]?.id
  );
  const [activeTab, setActiveTab] = useState<string>("pending");

  const activeSelectedId =
    selectedOrderId !== undefined ? selectedOrderId : internalSelectedId;

  // คำนวณจำนวนในแต่ละแท็บ
  const counts = useMemo(() => {
    return {
      pending: orders.filter((o) => o.status === "pending").length,
      paid: orders.filter((o) => o.status === "paid").length,
      ready: orders.filter((o) => o.status === "ready").length,
      rejected: orders.filter((o) => o.status === "rejected").length,
      all: orders.length,
    };
  }, [orders]);

  // แท็บสถานะกรองข้อมูล
  const filterTabs = [
    { id: "pending", label: `รอตรวจ (${counts.pending})` },
    { id: "paid", label: "ชำระแล้ว" },
    { id: "ready", label: "พร้อมรับ" },
    { id: "rejected", label: "ปฏิเสธ" },
    { id: "all", label: "ทั้งหมด" },
  ];

  // กรองข้อมูลตามแท็บสถานะที่เลือก (แสดงทั้งหมดและใช้การเลื่อนแทนแบ่งหน้า)
  const filteredOrders = useMemo(() => {
    if (activeTab === "all") return orders;
    return orders.filter((o) => o.status === activeTab);
  }, [orders, activeTab]);

  const hasScroll = filteredOrders.length > 6;

  const handleTabClick = (tabId: string) => {
    setActiveTab(tabId);
    onStatusFilterChange?.(tabId);
  };

  const handleRowClick = (order: AdminOrderRecord) => {
    if (selectedOrderId === undefined) {
      setInternalSelectedId(order.id);
    }
    onSelectOrder?.(order);
  };

  return (
    <div
      className={`box-border flex flex-col items-start p-0 w-full max-w-[605px] h-[576px] bg-[#FFFFFF] border border-[#E6DDDA] rounded-[16px] overflow-hidden shadow-sm ${className}`}
    >
      {/* 1. Header Filter Tabs Frame (Height: 65px, Padding: 16px, Gap: 6px) */}
      <div className="box-border flex flex-row items-center px-[16px] py-[16px] gap-[6px] w-full h-[65px] self-stretch shrink-0 border-b border-transparent overflow-x-auto">
        {filterTabs.map((tab) => {
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => handleTabClick(tab.id)}
              className={`box-border flex flex-row items-center px-[12px] py-[6px] h-[33px] rounded-full transition-colors duration-150 cursor-pointer whitespace-nowrap shrink-0 border-0 ${isActive
                  ? "bg-[#800020] text-[#FFFFFF]"
                  : "bg-[#F3EEEC] text-[#625B5D] hover:bg-[#E6DDDA]/60"
                }`}
            >
              <span className="font-sans font-semibold text-[13px] leading-[21px]">
                {tab.label}
              </span>
            </button>
          );
        })}
      </div>

      {/* 2. Table Column Headers Frame (Height: 40px, Padding: 10px 16px, Gap: 10px, BG: #F3EEEC) */}
      <div
        className={`box-border flex flex-row items-center py-[10px] pl-[16px] gap-[10px] w-full h-[40px] bg-[#F3EEEC] self-stretch shrink-0 select-none ${
          hasScroll ? "pr-[22px]" : "pr-[16px]"
        }`}
      >
        {/* คอลัมน์ 1: เลขที่ (96px) */}
        <div className="w-[96px] shrink-0 font-sans font-semibold text-[12px] leading-[20px] text-[#625B5D]">
          เลขที่
        </div>

        {/* คอลัมน์ 2: นักศึกษา (flex-1 min-w-0) */}
        <div className="flex-1 min-w-0 font-sans font-semibold text-[12px] leading-[20px] text-[#625B5D]">
          นักศึกษา
        </div>

        {/* คอลัมน์ 3: ไซซ์ (52px) */}
        <div className="w-[52px] shrink-0 font-sans font-semibold text-[12px] leading-[20px] text-[#625B5D]">
          ไซซ์
        </div>

        {/* คอลัมน์ 4: ยอด (56px) */}
        <div className="w-[56px] shrink-0 font-sans font-semibold text-[12px] leading-[20px] text-[#625B5D]">
          ยอด
        </div>

        {/* คอลัมน์ 5: สถานะ (106px) */}
        <div className="w-[106px] shrink-0 font-sans font-semibold text-[12px] leading-[20px] text-[#625B5D]">
          สถานะ
        </div>
      </div>

      {/* 3. Table Rows Body (Height: 408px พอดี 6 แถว และเลื่อนด้วยลูกกลิ้งเมาส์เมื่อมีเกิน 6 รายการ) */}
      <div className="flex flex-col w-full flex-1 h-[408px] overflow-y-auto overscroll-contain [&::-webkit-scrollbar]:w-[6px] [&::-webkit-scrollbar-track]:bg-transparent [&::-webkit-scrollbar-thumb]:bg-[#E6DDDA] [&::-webkit-scrollbar-thumb]:rounded-full hover:[&::-webkit-scrollbar-thumb]:bg-[#800020]/40">
        {filteredOrders.length > 0 ? (
          filteredOrders.map((order) => {
            const isRowHighlighted = activeSelectedId
              ? activeSelectedId === order.id
              : order.isHighlighted;

            return (
              <div
                key={order.id}
                onClick={() => handleRowClick(order)}
                className={`box-border flex flex-row items-center px-[16px] py-[12px] gap-[10px] w-full min-h-[68px] shrink-0 border-t border-[#E6DDDA] transition-colors self-stretch cursor-pointer ${
                  isRowHighlighted
                    ? "bg-[#F7E9EC]"
                    : "bg-[#FFFFFF] hover:bg-[#FAF7F5]"
                }`}
              >
                {/* 1. เลขที่คำสั่งซื้อ (96px) */}
                <div className="w-[96px] shrink-0">
                  <span className="font-sans font-semibold text-[14px] leading-[23px] text-[#1E1A1B]">
                    {order.orderNumber}
                  </span>
                </div>

                {/* 2. ข้อมูลนักศึกษา (flex-1 min-w-0: ชื่อ + รหัสนักศึกษา) */}
                <div className="flex flex-col items-start flex-1 min-w-0">
                  <span className="font-sans font-medium text-[16px] leading-[23px] text-[#1E1A1B] truncate w-full">
                    {order.studentName}
                  </span>
                  <span className="font-sans font-normal text-[16px] leading-[20px] text-[#8E8688] truncate w-full">
                    {order.studentId}
                  </span>
                </div>

                {/* 3. ไซซ์และจำนวน (52px) */}
                <div className="w-[52px] shrink-0">
                  <span className="font-sans font-normal text-[14px] leading-[23px] text-[#1E1A1B]">
                    {order.sizeText}
                  </span>
                </div>

                {/* 4. ยอดเงิน (56px) */}
                <div className="w-[56px] shrink-0">
                  <span className="font-sans font-normal text-[14px] leading-[23px] text-[#1E1A1B]">
                    {order.amount}
                  </span>
                </div>

                {/* 5. ป้ายสถานะ (106px) */}
                <div className="w-[106px] shrink-0 flex items-center">
                  <StatusBadge status={order.status} label={order.statusLabel} />
                </div>
              </div>
            );
          })
        ) : (
          <div className="flex flex-col items-center justify-center p-12 text-[#8E8688] flex-1">
            <span className="font-sans text-[14px]">ไม่พบรายการคำสั่งซื้อในหมวดนี้</span>
          </div>
        )}
      </div>

      {/* 4. Footer Frame (Height: 61px, Padding: 14px 16px, Border-top: 1px #E6DDDA) */}
      <div className="box-border flex flex-row justify-between items-center px-[16px] py-[14px] w-full h-[61px] border-t border-[#E6DDDA] shrink-0 bg-[#FFFFFF]">
        {/* ข้อความแสดงจำนวนรายการ */}
        <span className="font-sans font-normal text-[13px] leading-[21px] text-[#625B5D]">
          แสดงทั้งหมด {filteredOrders.length} รายการ
          {activeTab !== "all" && ` (จาก ${orders.length} รายการ)`}
        </span>

        {/* คำแนะนำการเลื่อนเมื่อมีรายการเกิน 6 แถว */}
        {hasScroll && (
          <div className="flex flex-row items-center gap-[6px] text-[#8E8688]">
            <svg
              width="14"
              height="14"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <path d="M12 5v14" />
              <path d="m19 12-7 7-7-7" />
            </svg>
            <span className="font-sans text-[12px] leading-[20px]">
              เลื่อนเพื่อดูเพิ่มเติม
            </span>
          </div>
        )}
      </div>
    </div>
  );
}

export { AdminOrderTable };