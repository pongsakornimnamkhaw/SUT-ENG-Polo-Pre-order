"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { AdminOrderRecord } from "@/components/AdminOrderTable";

export type PickupFilterTab = "ready" | "picked_up" | "pending" | "all";

export interface PickupOrderRecord extends AdminOrderRecord {
  studentEmail?: string;
  size?: string;
  quantity?: number;
  updatedAtText?: string;
  pickedUpAtIso?: string | null;
  pickedUpTimeText?: string;
  pickedUpDateTimeText?: string;
}

export interface PickupOrderTableProps {
  orders: PickupOrderRecord[];
  selectedOrderId?: string;
  searchQuery?: string;
  onSearchChange?: (value: string) => void;
  onSelectOrder?: (order: PickupOrderRecord) => void;
  onTabChange?: (tab: PickupFilterTab) => void;
  className?: string;
}

function parseQuantity(order: PickupOrderRecord): number {
  if (typeof order.quantity === "number" && order.quantity > 0) {
    return order.quantity;
  }
  const match = order.sizeText.trim().match(/[×xX*]\s*(\d+)$/);
  return match ? parseInt(match[1], 10) || 1 : 1;
}

function PickupStatusPill({ order }: { order: PickupOrderRecord }) {
  const isPickedUp = order.status === "verified" && Boolean(order.pickedUpAtIso);
  const isReady = order.status === "verified" && !order.pickedUpAtIso;

  if (isPickedUp) {
    return (
      <div className="box-border inline-flex flex-row items-center px-[10px] py-[3px] gap-[6px] h-[25px] rounded-full bg-[#E4F3EA] text-[#16794C] shrink-0 select-none">
        <span className="w-[7px] h-[7px] rounded-full bg-[#16794C] shrink-0" aria-hidden="true" />
        <span className="font-sans font-semibold text-[12px] leading-[19px] whitespace-nowrap">
          รับเสื้อแล้ว
        </span>
      </div>
    );
  }

  if (isReady) {
    return (
      <div className="box-border inline-flex flex-row items-center px-[10px] py-[3px] gap-[6px] h-[25px] rounded-full bg-[#FFF2D9] text-[#9A5B00] shrink-0 select-none">
        <span className="w-[7px] h-[7px] rounded-full bg-[#9A5B00] shrink-0" aria-hidden="true" />
        <span className="font-sans font-semibold text-[12px] leading-[19px] whitespace-nowrap">
          พร้อมรับเสื้อ
        </span>
      </div>
    );
  }

  if (order.status === "rejected") {
    return (
      <div className="box-border inline-flex flex-row items-center px-[10px] py-[3px] gap-[6px] h-[25px] rounded-full bg-[#FCE8E6] text-[#B42318] shrink-0 select-none">
        <span className="w-[7px] h-[7px] rounded-full bg-[#B42318] shrink-0" aria-hidden="true" />
        <span className="font-sans font-semibold text-[12px] leading-[19px] whitespace-nowrap">
          สลิปไม่ถูกต้อง
        </span>
      </div>
    );
  }

  return (
    <div className="box-border inline-flex flex-row items-center px-[10px] py-[3px] gap-[6px] h-[25px] rounded-full bg-[#F3EEEC] text-[#625B5D] shrink-0 select-none">
      <span className="w-[7px] h-[7px] rounded-full bg-[#8E8688] shrink-0" aria-hidden="true" />
      <span className="font-sans font-semibold text-[12px] leading-[19px] whitespace-nowrap">
        รอตรวจสลิป
      </span>
    </div>
  );
}

const ROW_HEIGHT = 58;
const SCROLL_STEP = ROW_HEIGHT * 3;

export default function PickupOrderTable({
  orders,
  selectedOrderId,
  searchQuery = "",
  onSearchChange,
  onSelectOrder,
  onTabChange,
  className = "",
}: PickupOrderTableProps) {
  const [activeTab, setActiveTab] = useState<PickupFilterTab>("ready");
  const listRef = useRef<HTMLDivElement>(null);
  const rowRefs = useRef<Map<string, HTMLDivElement>>(new Map());
  const [scrollState, setScrollState] = useState({ canUp: false, canDown: false });

  const counts = useMemo(() => {
    const validOrders = orders.filter((o) => o.status !== "rejected");
    return {
      ready: orders.filter((o) => o.status === "verified" && !o.pickedUpAtIso).length,
      picked_up: orders.filter((o) => o.status === "verified" && Boolean(o.pickedUpAtIso)).length,
      pending: orders.filter((o) => o.status === "pending").length,
      all: validOrders.length,
    };
  }, [orders]);

  const filterTabs: { id: PickupFilterTab; label: string }[] = [
    { id: "ready", label: `พร้อมรับเสื้อ (${counts.ready})` },
    { id: "picked_up", label: `รับเสื้อแล้ว (${counts.picked_up})` },
    { id: "pending", label: `รอตรวจสลิป (${counts.pending})` },
    { id: "all", label: `ทั้งหมด (${counts.all})` },
  ];

  const filteredOrders = useMemo(() => {
    switch (activeTab) {
      case "ready":
        return orders.filter((o) => o.status === "verified" && !o.pickedUpAtIso);
      case "picked_up":
        return orders.filter((o) => o.status === "verified" && Boolean(o.pickedUpAtIso));
      case "pending":
        return orders.filter((o) => o.status === "pending");
      case "all":
      default:
        return orders.filter((o) => o.status !== "rejected");
    }
  }, [orders, activeTab]);

  const hasScroll = filteredOrders.length > 6;

  const syncScrollState = useCallback(() => {
    const el = listRef.current;
    if (!el) return;
    const canUp = el.scrollTop > 1;
    const canDown = el.scrollTop + el.clientHeight < el.scrollHeight - 1;
    setScrollState((prev) =>
      prev.canUp === canUp && prev.canDown === canDown ? prev : { canUp, canDown }
    );
  }, []);

  // รีเซ็ตการเลื่อนกลับด้านบนเมื่อสลับแท็บหรือค้นหา และอัปเดตสถานะปุ่มลูกศร
  useEffect(() => {
    const el = listRef.current;
    if (el) el.scrollTop = 0;
    const id = requestAnimationFrame(syncScrollState);
    return () => cancelAnimationFrame(id);
  }, [activeTab, searchQuery, syncScrollState]);

  // อัปเดตสถานะปุ่มลูกศรเมื่อจำนวนรายการเปลี่ยน
  useEffect(() => {
    const id = requestAnimationFrame(syncScrollState);
    return () => cancelAnimationFrame(id);
  }, [filteredOrders.length, syncScrollState]);

  const scrollByStep = (direction: -1 | 1) => {
    listRef.current?.scrollBy({ top: direction * SCROLL_STEP, behavior: "smooth" });
  };

  const handleTabClick = (tab: PickupFilterTab) => {
    setActiveTab(tab);
    onTabChange?.(tab);
  };

  const handleListKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    if (e.key !== "ArrowDown" && e.key !== "ArrowUp") return;
    if (filteredOrders.length === 0) return;

    e.preventDefault();
    const currentIndex = filteredOrders.findIndex((o) => o.id === selectedOrderId);
    const nextIndex =
      e.key === "ArrowDown"
        ? currentIndex < 0
          ? 0
          : Math.min(filteredOrders.length - 1, currentIndex + 1)
        : currentIndex < 0
          ? 0
          : Math.max(0, currentIndex - 1);

    const nextOrder = filteredOrders[nextIndex];
    if (!nextOrder) return;
    onSelectOrder?.(nextOrder);
    rowRefs.current.get(nextOrder.id)?.scrollIntoView({ block: "nearest", behavior: "smooth" });
  };

  return (
    <div
      className={`box-border flex flex-col items-start p-0 w-full bg-[#FFFFFF] border border-[#E6DDDA] rounded-[16px] overflow-hidden shadow-sm ${className}`}
    >
      {/* 1. Filter Tabs Toolbar + Search Box */}
      <div className="box-border flex flex-col sm:flex-row sm:items-center sm:justify-between px-[16px] py-[12px] gap-[10px] w-full min-h-[57px] self-stretch shrink-0">
        <div className="flex flex-row items-center gap-[6px] overflow-x-auto min-w-0">
          {filterTabs.map((tab) => {
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => handleTabClick(tab.id)}
                className={`box-border flex flex-row items-center px-[10px] py-[5px] h-[29px] rounded-full transition-colors duration-150 cursor-pointer whitespace-nowrap shrink-0 border-0 ${
                  isActive
                    ? "bg-[#800020] text-[#FFFFFF]"
                    : "bg-[#F3EEEC] text-[#625B5D] hover:bg-[#E6DDDA]/60"
                }`}
              >
                <span className="font-sans font-semibold text-[12px] leading-[19px]">
                  {tab.label}
                </span>
              </button>
            );
          })}
        </div>

        {/* ช่องค้นหาเลขออเดอร์ / รหัสนักศึกษา / อีเมล */}
        <div className="relative flex items-center w-full sm:w-[210px] 2xl:w-[245px] shrink-0">
          <svg
            width="14"
            height="14"
            viewBox="0 0 24 24"
            fill="none"
            stroke="#6D6E70"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
            className="absolute left-3 pointer-events-none"
          >
            <circle cx="11" cy="11" r="8" />
            <line x1="21" y1="21" x2="16.65" y2="16.65" />
          </svg>
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => onSearchChange?.(e.target.value)}
            placeholder="ค้นหาเลขออเดอร์ / รหัส / อีเมล"
            aria-label="ค้นหาเลขออเดอร์ รหัสนักศึกษา หรืออีเมล"
            className="w-full h-[34px] pl-8.5 pr-3 rounded-[8px] bg-[#FAF7F5] border border-[#EAE4DF] font-sans text-[12px] text-[#1F1A1C] placeholder:text-[#6D6E70] focus:outline-none focus:bg-[#FFFFFF] focus:border-[#800020]"
          />
        </div>
      </div>

      {/* 2. Table Header Row */}
      <div
        className={`box-border flex flex-row items-center py-[9px] pl-[16px] gap-[10px] w-full h-[36px] bg-[#F3EEEC] self-stretch shrink-0 select-none ${
          hasScroll ? "pr-[22px]" : "pr-[16px]"
        }`}
      >
        <div className="w-[88px] sm:w-[92px] shrink-0 font-sans font-semibold text-[12px] leading-[18px] text-[#625B5D]">
          เลขที่
        </div>
        <div className="flex-1 min-w-0 font-sans font-semibold text-[12px] leading-[18px] text-[#625B5D]">
          นักศึกษา (รหัส / อีเมล)
        </div>
        <div className="hidden sm:block w-[68px] shrink-0 font-sans font-semibold text-[12px] leading-[18px] text-[#625B5D]">
          ไซซ์
        </div>
        <div className="hidden md:block w-[52px] shrink-0 font-sans font-semibold text-[12px] leading-[18px] text-[#625B5D]">
          จำนวน
        </div>
        <div className="w-[110px] sm:w-[120px] shrink-0 font-sans font-semibold text-[12px] leading-[18px] text-[#625B5D]">
          สถานะ
        </div>
      </div>

      {/* 3. Table Rows Body (Height 348px พอดี 6 แถว เลื่อนดูรายการได้ทั้งเมาส์และปุ่มลูกศร) */}
      <div
        ref={listRef}
        tabIndex={0}
        onScroll={syncScrollState}
        onKeyDown={handleListKeyDown}
        aria-label="รายการคำสั่งซื้อสำหรับรับเสื้อ"
        className="flex flex-col w-full h-[348px] overflow-y-auto overscroll-contain border-t border-[#E6DDDA] focus:outline-none [&::-webkit-scrollbar]:w-[6px] [&::-webkit-scrollbar-track]:bg-transparent [&::-webkit-scrollbar-thumb]:bg-[#E6DDDA] [&::-webkit-scrollbar-thumb]:rounded-full hover:[&::-webkit-scrollbar-thumb]:bg-[#800020]/40"
      >
        {filteredOrders.length > 0 ? (
          filteredOrders.map((order, index) => {
            const isSelected = selectedOrderId === order.id;
            const qty = parseQuantity(order);
            const subline =
              order.studentEmail && order.studentEmail !== order.studentId
                ? `${order.studentId} · ${order.studentEmail}`
                : order.studentId;

            return (
              <div
                key={order.id}
                ref={(el) => {
                  if (el) rowRefs.current.set(order.id, el);
                  else rowRefs.current.delete(order.id);
                }}
                onClick={() => {
                  onSelectOrder?.(order);
                  listRef.current?.focus({ preventScroll: true });
                }}
                className={`box-border flex flex-row items-center px-[16px] py-[10px] gap-[10px] w-full min-h-[58px] shrink-0 transition-colors cursor-pointer ${
                  index > 0 ? "border-t border-[#E6DDDA]" : ""
                } ${isSelected ? "bg-[#F7E9EC]" : "bg-[#FFFFFF] hover:bg-[#FAF7F5]"}`}
              >
                {/* 1. เลขที่คำสั่งซื้อ */}
                <div className="w-[88px] sm:w-[92px] shrink-0">
                  <span
                    className={`font-sans font-semibold text-[14px] leading-[20px] ${
                      isSelected ? "text-[#800020]" : "text-[#1E1A1B]"
                    }`}
                  >
                    {order.orderNumber}
                  </span>
                </div>

                {/* 2. นักศึกษา (ชื่อ + รหัส/อีเมล) */}
                <div className="flex flex-col items-start flex-1 min-w-0">
                  <span className="font-sans font-semibold text-[16px] leading-[19px] text-[#1E1A1B] truncate w-full">
                    {order.studentName}
                  </span>
                  <span className="font-sans font-normal text-[13px] leading-[16px] text-[#6D6E70] truncate w-full">
                    {subline}
                  </span>
                </div>

                {/* 3. ไซซ์ */}
                <div className="hidden sm:block w-[68px] shrink-0">
                  <span className="font-sans font-medium text-[13px] leading-[20px] text-[#1E1A1B]">
                    {order.sizeText}
                  </span>
                </div>

                {/* 4. จำนวน */}
                <div className="hidden md:block w-[52px] shrink-0">
                  <span className="font-sans font-normal text-[13px] leading-[20px] text-[#1E1A1B]">
                    {qty} ตัว
                  </span>
                </div>

                {/* 5. สถานะ */}
                <div className="w-[110px] sm:w-[120px] shrink-0 flex items-center">
                  <PickupStatusPill order={order} />
                </div>
              </div>
            );
          })
        ) : (
          <div className="flex flex-col items-center justify-center py-16 px-6 text-[#8E8688] flex-1">
            <span className="font-sans text-[14px]">ไม่พบรายการคำสั่งซื้อในหมวดนี้</span>
          </div>
        )}
      </div>

      {/* 4. Scroll Footer (แสดงจำนวนรายการ + ปุ่มลูกศรขึ้น/ลงสำหรับเลื่อนดูรายการ) */}
      <div className="box-border flex flex-row justify-between items-center px-[16px] py-[10px] w-full min-h-[48px] border-t border-[#E6DDDA] bg-[#FFFFFF] shrink-0">
        <span className="font-sans font-normal text-[12px] leading-[18px] text-[#6D6E70]">
          แสดงทั้งหมด {filteredOrders.length} รายการ
          {activeTab !== "all" && ` (จาก ${counts.all} รายการ)`}
        </span>

        <div className="flex flex-row items-center gap-[8px]">
          {hasScroll && (
            <span className="hidden sm:inline font-sans text-[12px] leading-[18px] text-[#8E8688]">
              เลื่อนเพื่อดูเพิ่มเติม
            </span>
          )}
          <div className="flex flex-row items-center gap-[4px]">
            <button
              type="button"
              onClick={() => scrollByStep(-1)}
              disabled={!scrollState.canUp}
              title="เลื่อนรายการขึ้น"
              aria-label="เลื่อนรายการขึ้น"
              className="inline-flex items-center justify-center w-[28px] h-[28px] rounded-[6px] bg-[#FFFFFF] text-[#1F1A1C] border border-[#E6DDDA] hover:bg-[#FAF7F5] hover:border-[#800020]/50 hover:text-[#800020] transition-colors cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed disabled:hover:bg-[#FFFFFF] disabled:hover:border-[#E6DDDA] disabled:hover:text-[#1F1A1C]"
            >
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
                <path d="m18 15-6-6-6 6" />
              </svg>
            </button>
            <button
              type="button"
              onClick={() => scrollByStep(1)}
              disabled={!scrollState.canDown}
              title="เลื่อนรายการลง"
              aria-label="เลื่อนรายการลง"
              className="inline-flex items-center justify-center w-[28px] h-[28px] rounded-[6px] bg-[#FFFFFF] text-[#1F1A1C] border border-[#E6DDDA] hover:bg-[#FAF7F5] hover:border-[#800020]/50 hover:text-[#800020] transition-colors cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed disabled:hover:bg-[#FFFFFF] disabled:hover:border-[#E6DDDA] disabled:hover:text-[#1F1A1C]"
            >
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
                <path d="m6 9 6 6 6-6" />
              </svg>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

export { PickupOrderTable };

