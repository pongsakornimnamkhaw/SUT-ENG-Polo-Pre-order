"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { AdminOrderRecord } from "@/components/AdminOrderTable";

export type PickupFilterTab =
  | "ready_pickup"
  | "ready_shipping"
  | "picked_up"
  | "pending"
  | "all";

export interface PickupOrderRecord extends AdminOrderRecord {
  studentEmail?: string;
  size?: string;
  quantity?: number;
  updatedAtText?: string;
  pickedUpAtIso?: string | null;
  pickedUpTimeText?: string;
  pickedUpDateTimeText?: string;
  shippedTimeText?: string;
  shippedDateTimeText?: string;
}

export function isOrderFulfilled(order: PickupOrderRecord): boolean {
  return order.deliveryMethod === "shipping"
    ? Boolean(order.shippedAtIso)
    : Boolean(order.pickedUpAtIso);
}

export function isReadyForPickup(order: PickupOrderRecord): boolean {
  return (
    order.status === "verified" &&
    order.deliveryMethod !== "shipping" &&
    !order.pickedUpAtIso
  );
}

export function isReadyForShipping(order: PickupOrderRecord): boolean {
  return (
    order.status === "verified" &&
    order.deliveryMethod === "shipping" &&
    !order.shippedAtIso
  );
}

export interface PickupOrderTableProps {
  orders: PickupOrderRecord[];
  selectedOrderId?: string;
  activeTab?: PickupFilterTab;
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
  const isShipping = order.deliveryMethod === "shipping";
  const isFulfilled = order.status === "verified" && isOrderFulfilled(order);
  const isReady = order.status === "verified" && !isOrderFulfilled(order);

  if (isFulfilled) {
    return (
      <div className="box-border inline-flex flex-row items-center px-[12px] py-[5px] gap-[6px] h-[31px] rounded-full bg-[#E4F3EA] text-[#16794C] shrink-0 select-none">
        <span className="w-[8px] h-[8px] rounded-full bg-[#16794C] shrink-0" aria-hidden="true" />
        <span className="font-sans font-semibold text-[13px] leading-[21px] whitespace-nowrap">
          {isShipping ? "จัดส่งแล้ว" : "รับเสื้อแล้ว"}
        </span>
      </div>
    );
  }

  if (isReady) {
    return (
      <div className="box-border inline-flex flex-row items-center px-[12px] py-[5px] gap-[6px] h-[31px] rounded-full bg-[#FFF2D9] text-[#9A5B00] shrink-0 select-none">
        <span className="w-[8px] h-[8px] rounded-full bg-[#9A5B00] shrink-0" aria-hidden="true" />
        <span className="font-sans font-semibold text-[13px] leading-[21px] whitespace-nowrap">
          {isShipping ? "รอจัดส่ง" : "พร้อมรับเสื้อ"}
        </span>
      </div>
    );
  }

  if (order.status === "rejected") {
    return (
      <div className="box-border inline-flex flex-row items-center px-[12px] py-[5px] gap-[6px] h-[31px] rounded-full bg-[#FCE8E6] text-[#B42318] shrink-0 select-none">
        <span className="w-[8px] h-[8px] rounded-full bg-[#B42318] shrink-0" aria-hidden="true" />
        <span className="font-sans font-semibold text-[13px] leading-[21px] whitespace-nowrap">
          สลิปไม่ถูกต้อง
        </span>
      </div>
    );
  }

  return (
    <div className="box-border inline-flex flex-row items-center px-[12px] py-[5px] gap-[6px] h-[31px] rounded-full bg-surface-sunken text-ink-soft shrink-0 select-none">
      <span className="w-[8px] h-[8px] rounded-full bg-ink-faint shrink-0" aria-hidden="true" />
      <span className="font-sans font-semibold text-[13px] leading-[21px] whitespace-nowrap">
        รอตรวจสลิป
      </span>
    </div>
  );
}

const ROW_HEIGHT = 68;
const SCROLL_STEP = ROW_HEIGHT * 3;

export default function PickupOrderTable({
  orders,
  selectedOrderId,
  activeTab: controlledActiveTab,
  searchQuery = "",
  onSearchChange,
  onSelectOrder,
  onTabChange,
  className = "",
}: PickupOrderTableProps) {
  const [internalActiveTab, setInternalActiveTab] = useState<PickupFilterTab>("ready_pickup");
  const activeTab = controlledActiveTab ?? internalActiveTab;
  const listRef = useRef<HTMLDivElement>(null);
  const rowRefs = useRef<Map<string, HTMLDivElement>>(new Map());
  const [scrollState, setScrollState] = useState({ canUp: false, canDown: false });

  const counts = useMemo(() => {
    const validOrders = orders.filter((o) => o.status !== "rejected" && o.status !== "cancelled");
    return {
      ready_pickup: orders.filter((o) => isReadyForPickup(o)).length,
      ready_shipping: orders.filter((o) => isReadyForShipping(o)).length,
      picked_up: orders.filter((o) => o.status === "verified" && isOrderFulfilled(o)).length,
      pending: orders.filter((o) => o.status === "pending").length,
      all: validOrders.length,
    };
  }, [orders]);

  const filterTabs: { id: PickupFilterTab; label: string }[] = [
    { id: "ready_pickup", label: `รอรับ (${counts.ready_pickup})` },
    { id: "ready_shipping", label: `รอจัดส่ง (${counts.ready_shipping})` },
    { id: "picked_up", label: `ส่งมอบ / จัดส่งแล้ว (${counts.picked_up})` },
    { id: "pending", label: `รอตรวจสลิป (${counts.pending})` },
    { id: "all", label: `ทั้งหมด (${counts.all})` },
  ];

  const filteredOrders = useMemo(() => {
    switch (activeTab) {
      case "ready_pickup":
        return orders.filter((o) => isReadyForPickup(o));
      case "ready_shipping":
        return orders.filter((o) => isReadyForShipping(o));
      case "picked_up":
        return orders.filter((o) => o.status === "verified" && isOrderFulfilled(o));
      case "pending":
        return orders.filter((o) => o.status === "pending");
      case "all":
      default:
        return orders.filter((o) => o.status !== "rejected" && o.status !== "cancelled");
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
    setInternalActiveTab(tab);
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
      className={`box-border flex flex-col items-start p-0 w-full bg-white border border-line rounded-[16px] overflow-hidden shadow-card ${className}`}
    >
      {/* 1. Filter Tabs Toolbar + Search Box (แถวเดียวกันบนจอใหญ่) */}
      <div className="box-border flex flex-col lg:flex-row lg:items-center lg:justify-between px-[16px] py-[14px] gap-[10px] w-full self-stretch shrink-0">
        <div className="flex flex-row items-center gap-[6px] overflow-x-auto min-w-0 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
          {filterTabs.map((tab) => {
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => handleTabClick(tab.id)}
                className={`box-border flex flex-row items-center px-[11px] py-[6px] h-[33px] rounded-full transition-colors duration-150 cursor-pointer whitespace-nowrap shrink-0 border-0 ${
                  isActive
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

        {/* ช่องค้นหาเลขออเดอร์ / รหัสนักศึกษา / ชื่อผู้รับ / เลขพัสดุ */}
        <div className="relative flex items-center w-full lg:w-[220px] xl:w-[230px] 2xl:w-[250px] shrink-0">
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
            placeholder="ค้นหาเลขออเดอร์ / รหัส / เลขพัสดุ"
            aria-label="ค้นหาเลขออเดอร์ รหัสนักศึกษา ชื่อผู้รับ หรือเลขพัสดุ"
            className="w-full h-[36px] pl-9 pr-3 rounded-[10px] bg-page border border-line font-sans text-[13px] text-ink placeholder:text-muted focus:outline-none focus:bg-white focus:border-burgundy"
          />
        </div>
      </div>

      {/* 2. Table Header Row */}
      <div
        className={`box-border flex flex-row items-center py-[10px] pl-[16px] gap-[10px] w-full h-[40px] bg-surface-sunken self-stretch shrink-0 select-none ${
          hasScroll ? "pr-[22px]" : "pr-[16px]"
        }`}
      >
        <div className="w-[84px] sm:w-[96px] shrink-0 font-sans font-semibold text-[12px] leading-[20px] text-ink-soft">
          เลขที่
        </div>
        <div className="flex-1 min-w-0 font-sans font-semibold text-[12px] leading-[20px] text-ink-soft">
          ผู้สั่งซื้อ (รหัส / อีเมล)
        </div>
        <div className="hidden sm:block w-[68px] shrink-0 font-sans font-semibold text-[12px] leading-[20px] text-ink-soft">
          ไซซ์
        </div>
        <div className="hidden md:block w-[52px] shrink-0 font-sans font-semibold text-[12px] leading-[20px] text-ink-soft">
          จำนวน
        </div>
        <div className="w-[110px] sm:w-[120px] shrink-0 font-sans font-semibold text-[12px] leading-[20px] text-ink-soft">
          สถานะ
        </div>
      </div>

      {/* 3. Table Rows Body (Height 408px พอดี 6 แถว เลื่อนดูรายการได้ทั้งเมาส์และปุ่มลูกศร) */}
      <div
        ref={listRef}
        tabIndex={0}
        onScroll={syncScrollState}
        onKeyDown={handleListKeyDown}
        aria-label="รายการคำสั่งซื้อสำหรับรับเสื้อ"
        className="flex flex-col w-full h-[408px] overflow-y-auto overscroll-contain border-t border-line focus:outline-none [&::-webkit-scrollbar]:w-[6px] [&::-webkit-scrollbar-track]:bg-transparent [&::-webkit-scrollbar-thumb]:bg-line [&::-webkit-scrollbar-thumb]:rounded-full hover:[&::-webkit-scrollbar-thumb]:bg-burgundy/40"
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
                className={`box-border flex flex-row items-center px-[16px] py-[12px] gap-[10px] w-full min-h-[68px] shrink-0 transition-colors cursor-pointer ${
                  index > 0 ? "border-t border-line" : ""
                } ${isSelected ? "bg-burgundy-tint" : "bg-white hover:bg-page"}`}
              >
                {/* 1. เลขที่คำสั่งซื้อ */}
                <div className="w-[84px] sm:w-[96px] shrink-0">
                  <span
                    className={`font-sans font-semibold text-[14px] leading-[23px] ${
                      isSelected ? "text-burgundy" : "text-ink"
                    }`}
                  >
                    {order.orderNumber}
                  </span>
                </div>

                {/* 2. นักศึกษา (ชื่อ + แท็กช่องทาง + รหัส/อีเมล) */}
                <div className="flex flex-col items-start flex-1 min-w-0">
                  <div className="flex items-center gap-1.5 w-full min-w-0">
                    <span className="font-sans font-medium text-[14px] sm:text-[16px] leading-[23px] text-ink truncate">
                      {order.studentName}
                    </span>
                    <span
                      className={`inline-flex shrink-0 items-center rounded-full px-2 py-0.5 font-sans font-semibold text-[11px] leading-[16px] ${
                        order.deliveryMethod === "shipping"
                          ? "bg-[#EAF1FB] text-[#1F4E99]"
                          : "bg-surface-sunken text-ink-soft"
                      }`}
                    >
                      {order.deliveryMethod === "shipping" ? "พัสดุ" : "รับเอง"}
                    </span>
                  </div>
                  <span className="font-sans font-normal text-[13px] sm:text-[14px] leading-[20px] text-ink-faint truncate w-full">
                    {subline}
                    {order.deliveryMethod === "shipping" && order.trackingNumber
                      ? ` · ${order.trackingNumber}`
                      : ""}
                  </span>
                </div>

                {/* 3. ไซซ์ */}
                <div className="hidden sm:block w-[68px] shrink-0">
                  <span className="font-sans font-normal text-[14px] leading-[23px] text-ink">
                    {order.sizeText}
                  </span>
                </div>

                {/* 4. จำนวน */}
                <div className="hidden md:block w-[52px] shrink-0">
                  <span className="font-sans font-normal text-[14px] leading-[23px] text-ink">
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
          <div className="flex flex-col items-center justify-center py-16 px-6 text-ink-faint flex-1">
            <span className="font-sans text-[14px]">ไม่พบรายการคำสั่งซื้อในหมวดนี้</span>
          </div>
        )}
      </div>

      {/* 4. Scroll Footer (แสดงจำนวนรายการ + ปุ่มลูกศรขึ้น/ลงสำหรับเลื่อนดูรายการ) */}
      <div className="box-border flex flex-row justify-between items-center px-[16px] py-[14px] w-full min-h-[61px] border-t border-line bg-white shrink-0">
        <span className="font-sans font-normal text-[13px] leading-[21px] text-ink-soft">
          แสดงทั้งหมด {filteredOrders.length} รายการ
          {activeTab !== "all" && ` (จาก ${counts.all} รายการ)`}
        </span>

        <div className="flex flex-row items-center gap-[8px]">
          {hasScroll && (
            <span className="hidden sm:inline font-sans text-[12px] leading-[18px] text-ink-faint">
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
              className="inline-flex items-center justify-center w-[28px] h-[28px] rounded-[6px] bg-white text-ink border border-line hover:bg-page hover:border-burgundy/50 hover:text-burgundy transition-colors cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed disabled:hover:bg-white disabled:hover:border-line disabled:hover:text-ink"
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
              className="inline-flex items-center justify-center w-[28px] h-[28px] rounded-[6px] bg-white text-ink border border-line hover:bg-page hover:border-burgundy/50 hover:text-burgundy transition-colors cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed disabled:hover:bg-white disabled:hover:border-line disabled:hover:text-ink"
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

