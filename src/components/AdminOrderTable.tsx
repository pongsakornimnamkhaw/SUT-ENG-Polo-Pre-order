"use client";

import React, { useState, useMemo } from "react";
import { UNIT_PRICE } from "@/lib/pricing";

export type AdminOrderStatus = "pending" | "verified" | "rejected" | "cancelled";

export type AdminOrderHistoryItem =
  | {
      id: string;
      kind: "slip";
      createdAtText: string;
      timestampMs: number;
      amountText: string;
      bankName: string;
      transferDateTime: string;
      slipUrl: string;
      slipMimeType: string;
      isLatest: boolean;
    }
  | {
      id: string;
      kind: "admin";
      createdAtText: string;
      timestampMs: number;
      adminName: string;
      /** order_edited = super admin แก้ไขคำสั่งซื้อโดยตรง */
      action: "order_status_changed" | "order_picked_up" | "order_shipped" | "order_edited";
      fromStatus?: AdminOrderStatus;
      toStatus?: AdminOrderStatus;
      pickedUp?: boolean;
      shipped?: boolean;
      trackingNumber?: string;
    };

export interface AdminOrderRecord {
  id: string;
  orderNumber: string;
  studentName: string;
  studentId: string;
  studentEmail?: string;
  isExternal?: boolean;
  sizeText: string;
  unitPrice?: number;
  deliveryMethod?: "pickup" | "shipping";
  shippingFee?: number;
  recipientName?: string | null;
  recipientPhone?: string | null;
  shippingAddress?: string | null;
  shippingPostalCode?: string | null;
  trackingNumber?: string | null;
  pickedUpAtIso?: string | null;
  shippedAtIso?: string | null;
  amount: number | string;
  enteredAmount?: number | string;
  transferDateTime?: string;
  bankName?: string;
  isAmountMatched?: boolean;
  hasSlip?: boolean;
  latestSlipId?: string;
  slipUrl?: string;
  /** ชนิดไฟล์สลิป เช่น image/png หรือ application/pdf */
  slipMimeType?: string;
  status: AdminOrderStatus;
  statusLabel?: string;
  rejectionReason?: string | null;
  /** คำสั่งซื้ออื่นที่สลิปหน้าตาเหมือนกัน (มี = ควรตรวจละเอียด) */
  duplicateSlipOrderNumbers?: string[];
  history?: AdminOrderHistoryItem[];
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

/** ยอดเงินของข้อมูลจำลอง = ราคาต่อตัว × จำนวน (+ ส่วนต่าง ใช้จำลองกรณียอดโอนไม่ตรง) */
const mockTotal = (quantity: number, diff = 0) => String(UNIT_PRICE * quantity + diff);

// ข้อมูลจำลองทั้งหมด 30 รายการ: รอตรวจสอบ 17, ตรวจสอบเสร็จสิ้น 11, ข้อมูลไม่ถูกต้อง 2
export const DEFAULT_MOCK_ADMIN_ORDERS: AdminOrderRecord[] = [
  // --- กลุ่มที่ 1: รอตรวจสอบ (Pending) 17 รายการ ---
  {
    id: "ord-001",
    orderNumber: "ENG-000123",
    studentName: "สมชาย ใจดี",
    studentId: "B6512345",
    sizeText: "M×1",
    amount: mockTotal(1),
    enteredAmount: mockTotal(1),
    transferDateTime: "07/11/2569 14:32",
    bankName: "กสิกรไทย",
    isAmountMatched: true,
    hasSlip: true,
    status: "pending",
    statusLabel: "รอตรวจสอบ",
    isHighlighted: true,
  },
  {
    id: "ord-002",
    orderNumber: "ENG-000122",
    studentName: "กมลชนก แสงทอง",
    studentId: "B6609871",
    sizeText: "S×2",
    amount: mockTotal(2),
    enteredAmount: mockTotal(2),
    transferDateTime: "07/11/2569 13:18",
    bankName: "ไทยพาณิชย์",
    isAmountMatched: true,
    hasSlip: true,
    status: "pending",
    statusLabel: "รอตรวจสอบ",
  },
  {
    id: "ord-003",
    orderNumber: "ENG-000121",
    studentName: "ธนพล วงศ์ใหญ่",
    studentId: "B6403312",
    sizeText: "XL×1",
    amount: mockTotal(1),
    enteredAmount: mockTotal(1),
    transferDateTime: "07/11/2569 11:05",
    bankName: "กรุงไทย",
    isAmountMatched: true,
    hasSlip: true,
    status: "pending",
    statusLabel: "รอตรวจสอบ",
  },
  {
    id: "ord-004",
    orderNumber: "ENG-000120",
    studentName: "วรเมธ ศิริวัฒน์",
    studentId: "B6520119",
    sizeText: "L×2",
    amount: mockTotal(2),
    enteredAmount: mockTotal(2, -50),
    transferDateTime: "06/11/2569 20:45",
    bankName: "กรุงเทพ",
    isAmountMatched: false,
    hasSlip: true,
    status: "pending",
    statusLabel: "รอตรวจสอบ",
  },
  {
    id: "ord-005",
    orderNumber: "ENG-000118",
    studentName: "ชลธิชา มั่นคง",
    studentId: "B6615432",
    sizeText: "M×1",
    amount: mockTotal(1),
    enteredAmount: mockTotal(1),
    transferDateTime: "06/11/2569 17:12",
    bankName: "กสิกรไทย",
    isAmountMatched: true,
    hasSlip: true,
    status: "pending",
    statusLabel: "รอตรวจสอบ",
  },
  {
    id: "ord-006",
    orderNumber: "ENG-000117",
    studentName: "กิตติศักดิ์ บุญช่วย",
    studentId: "B6408765",
    sizeText: "2XL×1",
    amount: mockTotal(1),
    enteredAmount: mockTotal(1),
    transferDateTime: "06/11/2569 15:30",
    bankName: "กรุงศรี",
    isAmountMatched: true,
    hasSlip: true,
    status: "pending",
    statusLabel: "รอตรวจสอบ",
  },
  {
    id: "ord-007",
    orderNumber: "ENG-000116",
    studentName: "นภัสสร รักษ์ดี",
    studentId: "B6504321",
    sizeText: "S×1",
    amount: mockTotal(1),
    hasSlip: true,
    status: "pending",
    statusLabel: "รอตรวจสอบ",
  },
  {
    id: "ord-008",
    orderNumber: "ENG-000115",
    studentName: "ศุภกร แก้ววิเชียร",
    studentId: "B6623456",
    sizeText: "3XL×1",
    amount: mockTotal(1),
    hasSlip: true,
    status: "pending",
    statusLabel: "รอตรวจสอบ",
  },
  {
    id: "ord-009",
    orderNumber: "ENG-000114",
    studentName: "พิมพาพร ยอดรักษ์",
    studentId: "B6311223",
    sizeText: "M×2",
    amount: mockTotal(2),
    hasSlip: true,
    status: "pending",
    statusLabel: "รอตรวจสอบ",
  },
  {
    id: "ord-010",
    orderNumber: "ENG-000113",
    studentName: "ธีรพงศ์ สุขประเสริฐ",
    studentId: "B6509988",
    sizeText: "L×1",
    amount: mockTotal(1),
    hasSlip: true,
    status: "pending",
    statusLabel: "รอตรวจสอบ",
  },
  {
    id: "ord-011",
    orderNumber: "ENG-000112",
    studentName: "กมลรัตน์ จินดามณี",
    studentId: "B6605544",
    sizeText: "S×1",
    amount: mockTotal(1),
    hasSlip: true,
    status: "pending",
    statusLabel: "รอตรวจสอบ",
  },
  {
    id: "ord-012",
    orderNumber: "ENG-000111",
    studentName: "เอกชัย สุวรรณ",
    studentId: "B6412390",
    sizeText: "XL×2",
    amount: mockTotal(2),
    hasSlip: true,
    status: "pending",
    statusLabel: "รอตรวจสอบ",
  },
  {
    id: "ord-013",
    orderNumber: "ENG-000110",
    studentName: "อนันต์ ศรีสุขสวัสดิ์",
    studentId: "B6503344",
    sizeText: "M×1",
    amount: mockTotal(1),
    hasSlip: true,
    status: "pending",
    statusLabel: "รอตรวจสอบ",
  },
  {
    id: "ord-014",
    orderNumber: "ENG-000109",
    studentName: "สุรีย์พร แสงจันทร์",
    studentId: "B6619988",
    sizeText: "L×1",
    amount: mockTotal(1),
    hasSlip: true,
    status: "pending",
    statusLabel: "รอตรวจสอบ",
  },
  {
    id: "ord-015",
    orderNumber: "ENG-000108",
    studentName: "วีรศักดิ์ มีสุข",
    studentId: "B6421100",
    sizeText: "2XL×2",
    amount: mockTotal(2),
    hasSlip: true,
    status: "pending",
    statusLabel: "รอตรวจสอบ",
  },
  {
    id: "ord-016",
    orderNumber: "ENG-000107",
    studentName: "กานดา สว่างวงศ์",
    studentId: "B6517766",
    sizeText: "S×2",
    amount: mockTotal(2),
    hasSlip: true,
    status: "pending",
    statusLabel: "รอตรวจสอบ",
  },
  {
    id: "ord-017",
    orderNumber: "ENG-000106",
    studentName: "จิรวัฒน์ บรรจงกิจ",
    studentId: "B6601122",
    sizeText: "XL×1",
    amount: mockTotal(1),
    hasSlip: true,
    status: "pending",
    statusLabel: "รอตรวจสอบ",
  },

  // --- กลุ่มที่ 2: ตรวจสอบแล้ว (Verified) 13 รายการ ---
  // 2.1 ตรวจสอบเสร็จสิ้น (Verified)
  {
    id: "ord-018",
    orderNumber: "ENG-000119",
    studentName: "ปวีณา ศรีสุข",
    studentId: "B6511120",
    sizeText: "L×1",
    amount: mockTotal(1),
    hasSlip: true,
    status: "verified",
    statusLabel: "ตรวจสอบเสร็จสิ้น",
  },
  {
    id: "ord-019",
    orderNumber: "ENG-000105",
    studentName: "พงศ์ศธร สมหมาย",
    studentId: "B6508821",
    sizeText: "M×1",
    amount: mockTotal(1),
    hasSlip: true,
    status: "verified",
    statusLabel: "ตรวจสอบเสร็จสิ้น",
  },
  {
    id: "ord-020",
    orderNumber: "ENG-000104",
    studentName: "นริศรา เพิ่มพูน",
    studentId: "B6612233",
    sizeText: "S×1",
    amount: mockTotal(1),
    hasSlip: true,
    status: "verified",
    statusLabel: "ตรวจสอบเสร็จสิ้น",
  },
  {
    id: "ord-021",
    orderNumber: "ENG-000103",
    studentName: "ภูริทัต มงคล",
    studentId: "B6409911",
    sizeText: "2XL×1",
    amount: mockTotal(1),
    hasSlip: true,
    status: "verified",
    statusLabel: "ตรวจสอบเสร็จสิ้น",
  },
  {
    id: "ord-022",
    orderNumber: "ENG-000102",
    studentName: "สุนิสา เกิดผล",
    studentId: "B6514455",
    sizeText: "L×2",
    amount: mockTotal(2),
    hasSlip: true,
    status: "verified",
    statusLabel: "ตรวจสอบเสร็จสิ้น",
  },
  {
    id: "ord-023",
    orderNumber: "ENG-000101",
    studentName: "อภิสิทธิ์ เจริญพร",
    studentId: "B6607788",
    sizeText: "M×1",
    amount: mockTotal(1),
    hasSlip: true,
    status: "verified",
    statusLabel: "ตรวจสอบเสร็จสิ้น",
  },
  {
    id: "ord-024",
    orderNumber: "ENG-000100",
    studentName: "ดวงใจ รักสงบ",
    studentId: "B6415566",
    sizeText: "S×2",
    amount: mockTotal(2),
    hasSlip: true,
    status: "verified",
    statusLabel: "ตรวจสอบเสร็จสิ้น",
  },
  {
    id: "ord-025",
    orderNumber: "ENG-000099",
    studentName: "ชัยวัฒน์ อัศวเดช",
    studentId: "B6506677",
    sizeText: "XL×1",
    amount: mockTotal(1),
    hasSlip: true,
    status: "verified",
    statusLabel: "ตรวจสอบเสร็จสิ้น",
  },

  // 2.2 ตรวจสอบเสร็จสิ้น (Verified)
  {
    id: "ord-026",
    orderNumber: "ENG-000098",
    studentName: "ณัฐวุฒิ ทองดี",
    studentId: "B6302245",
    sizeText: "XL×1",
    amount: mockTotal(1),
    hasSlip: true,
    status: "verified",
    statusLabel: "ตรวจสอบเสร็จสิ้น",
  },
  {
    id: "ord-027",
    orderNumber: "ENG-000097",
    studentName: "สุดารัตน์ พรหมมา",
    studentId: "B6401199",
    sizeText: "M×1",
    amount: mockTotal(1),
    hasSlip: true,
    status: "verified",
    statusLabel: "ตรวจสอบเสร็จสิ้น",
  },
  {
    id: "ord-028",
    orderNumber: "ENG-000096",
    studentName: "เกียรติศักดิ์ เสนา",
    studentId: "B6523311",
    sizeText: "L×1",
    amount: mockTotal(1),
    hasSlip: true,
    status: "verified",
    statusLabel: "ตรวจสอบเสร็จสิ้น",
  },

  // 2.3 ข้อมูลไม่ถูกต้อง (Rejected) 2 รายการ
  {
    id: "ord-029",
    orderNumber: "ENG-000087",
    studentName: "อรอุมา ใจงาม",
    studentId: "B6610045",
    sizeText: "S×1",
    amount: mockTotal(1),
    hasSlip: true,
    status: "rejected",
    statusLabel: "ข้อมูลไม่ถูกต้อง",
    rejectionReason: "ยอดเงินในสลิปไม่ตรงกับคำสั่งซื้อ",
  },
  {
    id: "ord-030",
    orderNumber: "ENG-000086",
    studentName: "ธนดล เจริญสุข",
    studentId: "B6502211",
    sizeText: "M×1",
    amount: mockTotal(1),
    hasSlip: true,
    status: "rejected",
    statusLabel: "ข้อมูลไม่ถูกต้อง",
    rejectionReason: "ภาพสลิปไม่ชัดเจนหรืออ่านข้อมูลไม่ได้",
  },
];

/**
 * ป้าย Status Badge ตามสเปก Figma:
 * - รอตรวจสอบ: BG #FFF2D9, Dot & Text #9A5B00
 * - ตรวจสอบเสร็จสิ้น: BG #E4F3EA, Dot & Text #1B7A43
 * - ข้อมูลไม่ถูกต้อง: BG #FCE8E6, Dot & Text #B42318
 */
function StatusBadge({ status, label }: { status: AdminOrderStatus; label?: string }) {
  const configs: Record<
    AdminOrderStatus,
    { bg: string; color: string; dot: string; defaultLabel: string }
  > = {
    pending: { bg: "bg-[#FFF2D9]", color: "text-[#9A5B00]", dot: "#9A5B00", defaultLabel: "รอตรวจสอบ" },
    verified: { bg: "bg-[#E4F3EA]", color: "text-[#1B7A43]", dot: "#1B7A43", defaultLabel: "ตรวจสอบเสร็จสิ้น" },
    rejected: { bg: "bg-[#FCE8E6]", color: "text-[#B42318]", dot: "#B42318", defaultLabel: "ข้อมูลไม่ถูกต้อง" },
    cancelled: { bg: "bg-surface-sunken", color: "text-ink-soft", dot: "#877E80", defaultLabel: "ยกเลิกแล้ว" },
  };

  const config = configs[status] || configs.pending;

  return (
    <div
      className={`box-border inline-flex flex-row items-center px-[12px] py-[5px] gap-[6px] h-[31px] rounded-full shrink-0 select-none ${config.bg}`}
    >
      <span
        className="w-[8px] h-[8px] rounded-full shrink-0"
        style={{ backgroundColor: config.dot }}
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
      verified: orders.filter((o) => o.status === "verified").length,
      rejected: orders.filter((o) => o.status === "rejected").length,
      cancelled: orders.filter((o) => o.status === "cancelled").length,
      all: orders.length,
    };
  }, [orders]);

  // แท็บสถานะกรองข้อมูล
  const filterTabs = [
    { id: "pending", label: `รอตรวจสอบ (${counts.pending})` },
    { id: "verified", label: `ตรวจสอบเสร็จสิ้น (${counts.verified})` },
    { id: "rejected", label: `ข้อมูลไม่ถูกต้อง (${counts.rejected})` },
    // นักศึกษายกเลิกเอง — แอดมินดูสลิปเพื่อคืนเงินได้
    { id: "cancelled", label: `ยกเลิกแล้ว (${counts.cancelled})` },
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
      className={`box-border flex flex-col items-start p-0 w-full h-[576px] bg-white border border-line rounded-[16px] overflow-hidden shadow-card ${className}`}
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
                  ? "bg-burgundy text-white"
                  : "bg-surface-sunken text-ink-soft hover:bg-line/60"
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
        className={`box-border flex flex-row items-center py-[10px] pl-[16px] gap-[10px] w-full h-[40px] bg-surface-sunken self-stretch shrink-0 select-none ${
          hasScroll ? "pr-[22px]" : "pr-[16px]"
        }`}
      >
        {/* คอลัมน์ 1: เลขที่ (96px) */}
        <div className="w-[84px] sm:w-[96px] shrink-0 font-sans font-semibold text-[12px] leading-[20px] text-ink-soft">
          เลขที่
        </div>

        {/* คอลัมน์ 2: นักศึกษา (flex-1 min-w-0) */}
        <div className="flex-1 min-w-0 font-sans font-semibold text-[12px] leading-[20px] text-ink-soft">
          นักศึกษา
        </div>

        {/* คอลัมน์ 3: ไซซ์ (52px) */}
        <div className="hidden sm:block w-[52px] shrink-0 font-sans font-semibold text-[12px] leading-[20px] text-ink-soft">
          ไซซ์
        </div>

        {/* คอลัมน์ 4: ยอด (56px) */}
        <div className="hidden sm:block w-[56px] shrink-0 font-sans font-semibold text-[12px] leading-[20px] text-ink-soft">
          ยอด
        </div>

        {/* คอลัมน์ 5: สถานะ (106px) */}
        <div className="w-[106px] shrink-0 font-sans font-semibold text-[12px] leading-[20px] text-ink-soft">
          สถานะ
        </div>
      </div>

      {/* 3. Table Rows Body (ยืดเต็มพื้นที่ที่เหลือระหว่างหัวตารางกับท้ายตาราง และเลื่อนด้วยลูกกลิ้งเมาส์เมื่อมีรายการเกินพื้นที่) */}
      <div className="flex flex-col w-full flex-1 min-h-0 overflow-y-auto overscroll-contain [&::-webkit-scrollbar]:w-[6px] [&::-webkit-scrollbar-track]:bg-transparent [&::-webkit-scrollbar-thumb]:bg-line [&::-webkit-scrollbar-thumb]:rounded-full hover:[&::-webkit-scrollbar-thumb]:bg-burgundy/40">
        {filteredOrders.length > 0 ? (
          filteredOrders.map((order) => {
            const isRowHighlighted = activeSelectedId
              ? activeSelectedId === order.id
              : order.isHighlighted;

            return (
              <div
                key={order.id}
                onClick={() => handleRowClick(order)}
                className={`box-border flex flex-row items-center px-[16px] py-[12px] gap-[10px] w-full min-h-[68px] shrink-0 border-t border-line transition-colors self-stretch cursor-pointer ${
                  isRowHighlighted
                    ? "bg-burgundy-tint"
                    : "bg-white hover:bg-page"
                }`}
              >
                {/* 1. เลขที่คำสั่งซื้อ (96px) */}
                <div className="w-[84px] sm:w-[96px] shrink-0">
                  <span className="font-sans font-semibold text-[14px] leading-[23px] text-ink">
                    {order.orderNumber}
                  </span>
                </div>

                {/* 2. ข้อมูลผู้สั่งซื้อ (flex-1 min-w-0: ชื่อ + รหัสนักศึกษา/บุคคลภายนอก) */}
                <div className="flex flex-col items-start flex-1 min-w-0">
                  <span className="font-sans font-medium text-[14px] sm:text-[16px] leading-[23px] text-ink truncate w-full">
                    {order.studentName}
                  </span>
                  <span className="font-sans font-normal text-[13px] sm:text-[15px] leading-[20px] text-ink-faint truncate w-full">
                    {order.isExternal || order.studentId === "บุคคลภายนอก"
                      ? order.studentEmail
                        ? `บุคคลภายนอก · ${order.studentEmail}`
                        : "บุคคลภายนอก"
                      : order.studentId}
                  </span>
                </div>

                {/* 3. ไซซ์และจำนวน (52px) */}
                <div className="hidden sm:block w-[52px] shrink-0">
                  <span className="font-sans font-normal text-[14px] leading-[23px] text-ink">
                    {order.sizeText}
                  </span>
                </div>

                {/* 4. ยอดเงิน (56px) */}
                <div className="hidden sm:block w-[56px] shrink-0">
                  <span className="font-sans font-normal text-[14px] leading-[23px] text-ink">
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
          <div className="flex flex-col items-center justify-center p-12 text-ink-faint flex-1">
            <span className="font-sans text-[14px]">ไม่พบรายการคำสั่งซื้อในหมวดนี้</span>
          </div>
        )}
      </div>

      {/* 4. Footer Frame (Height: 61px, Padding: 14px 16px, Border-top: 1px #E6DDDA) */}
      <div className="box-border flex flex-row justify-between items-center px-[16px] py-[14px] w-full h-[61px] border-t border-line shrink-0 bg-white">
        {/* ข้อความแสดงจำนวนรายการ */}
        <span className="font-sans font-normal text-[13px] leading-[21px] text-ink-soft">
          แสดงทั้งหมด {filteredOrders.length} รายการ
          {activeTab !== "all" && ` (จาก ${orders.length} รายการ)`}
        </span>

        {/* คำแนะนำการเลื่อนเมื่อมีรายการเกิน 6 แถว */}
        {hasScroll && (
          <div className="flex flex-row items-center gap-[6px] text-ink-faint">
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