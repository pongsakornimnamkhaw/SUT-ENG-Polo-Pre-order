"use client";

import { useEffect, useMemo, useState, useTransition } from "react";
import Image from "next/image";
import AdminNav, { DEFAULT_ADMIN_NAV_ITEMS, withSuperAdminItem } from "@/components/AdminNav";
import AdminCard from "@/components/AdminCard";
import PickupOrderTable, {
  isOrderFulfilled,
  type PickupOrderRecord,
} from "@/components/PickupOrderTable";
import PickupDetail from "@/components/PickupDetail";
import ExportExcelButton from "@/components/ExportExcelButton";
import { isValidSize, parseSizeQuantityText, SIZES, type Size } from "@/lib/pricing";
import { setOrderPickupStatus, setOrderShippingStatus } from "@/server/actions/orders";
import { logout } from "@/server/actions/auth";

export type PoloSize = Size;
type ChannelFilter = "all" | "pickup" | "shipping";

interface SizePickupProgressItem {
  size: PoloSize;
  pickedUp: number;
  total: number;
}

const thaiDateKeyFormatter = new Intl.DateTimeFormat("en-CA", {
  timeZone: "Asia/Bangkok",
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
});

const thaiDateTimeFormatter = new Intl.DateTimeFormat("th-TH", {
  timeZone: "Asia/Bangkok",
  day: "2-digit",
  month: "2-digit",
  year: "numeric",
  hour: "2-digit",
  minute: "2-digit",
  hour12: false,
});

const thaiTimeFormatter = new Intl.DateTimeFormat("th-TH", {
  timeZone: "Asia/Bangkok",
  hour: "2-digit",
  minute: "2-digit",
  hour12: false,
});

function parseOrderSizeAndQty(order: PickupOrderRecord): { size: PoloSize | null; qty: number } {
  if (order.size && isValidSize(order.size) && typeof order.quantity === "number") {
    return { size: order.size, qty: order.quantity };
  }
  const parsed = parseSizeQuantityText(order.sizeText);
  if (parsed) {
    return { size: parsed.size, qty: parsed.quantity };
  }
  return { size: null, qty: 1 };
}

function calculateSizePickupProgress(orders: PickupOrderRecord[]): {
  items: SizePickupProgressItem[];
  totalPickedUpShirts: number;
  totalEligibleShirts: number;
} {
  const totalBySize = new Map<PoloSize, number>(SIZES.map((size) => [size, 0]));
  const pickedBySize = new Map<PoloSize, number>(SIZES.map((size) => [size, 0]));

  orders
    .filter((o) => o.status === "verified")
    .forEach((order) => {
      const { size, qty } = parseOrderSizeAndQty(order);
      if (size) {
        totalBySize.set(size, (totalBySize.get(size) ?? 0) + qty);
        if (isOrderFulfilled(order)) {
          pickedBySize.set(size, (pickedBySize.get(size) ?? 0) + qty);
        }
      }
    });

  const items: SizePickupProgressItem[] = SIZES.map((size) => ({
    size,
    pickedUp: pickedBySize.get(size) ?? 0,
    total: totalBySize.get(size) ?? 0,
  }));

  const totalPickedUpShirts = items.reduce((sum, i) => sum + i.pickedUp, 0);
  const totalEligibleShirts = items.reduce((sum, i) => sum + i.total, 0);

  return { items, totalPickedUpShirts, totalEligibleShirts };
}

function formatBaht(val: string | number) {
  const num = Number(val);
  if (Number.isNaN(num)) return `${val} บาท`;
  return `${num.toLocaleString("en-US", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })} บาท`;
}

type PickupDashboardProps = {
  initialOrders: PickupOrderRecord[];
  admin: { name: string; email: string; isSuperAdmin?: boolean };
};

export default function PickupDashboard({ initialOrders, admin }: PickupDashboardProps) {
  const [orders, setOrders] = useState<PickupOrderRecord[]>(initialOrders);
  const [channelFilter, setChannelFilter] = useState<ChannelFilter>("all");
  const firstReadyOrder = useMemo(
    () =>
      initialOrders.find((o) => o.status === "verified" && !isOrderFulfilled(o)) ??
      initialOrders[0] ??
      null,
    [initialOrders]
  );
  const [selectedOrderId, setSelectedOrderId] = useState<string | null>(
    firstReadyOrder?.id ?? null
  );
  const [searchQuery, setSearchQuery] = useState<string>("");
  const [pendingOrderId, setPendingOrderId] = useState<string | null>(null);
  const [isSlipModalOpen, setIsSlipModalOpen] = useState<boolean>(false);
  const [isMobileSheetOpen, setIsMobileSheetOpen] = useState<boolean>(false);
  const [menuOpen, setMenuOpen] = useState<boolean>(false);
  const [, startTransition] = useTransition();

  const channelCounts = useMemo(() => {
    const valid = orders.filter((o) => o.status !== "rejected" && o.status !== "cancelled");
    return {
      all: valid.length,
      pickup: valid.filter((o) => o.deliveryMethod !== "shipping").length,
      shipping: valid.filter((o) => o.deliveryMethod === "shipping").length,
    };
  }, [orders]);

  const channelOrders = useMemo(() => {
    if (channelFilter === "pickup") {
      return orders.filter((o) => o.deliveryMethod !== "shipping");
    }
    if (channelFilter === "shipping") {
      return orders.filter((o) => o.deliveryMethod === "shipping");
    }
    return orders;
  }, [orders, channelFilter]);

  // คำนวณสถิติรวมสำหรับการ์ด KPI 4 ใบ (อิงตามช่องทางที่เลือก) และ Badge บน Sidebar (ทั้งระบบ)
  const stats = useMemo(() => {
    const allReadyCount = orders.filter(
      (o) => o.status === "verified" && !isOrderFulfilled(o)
    ).length;
    const pendingSlipCount = orders.filter((o) => o.status === "pending").length;

    const eligibleOrders = channelOrders.filter((o) => o.status === "verified");
    const eligibleCount = eligibleOrders.length;
    const eligibleShirts = eligibleOrders.reduce(
      (sum, o) => sum + parseOrderSizeAndQty(o).qty,
      0
    );

    const readyCount = eligibleOrders.filter((o) => !isOrderFulfilled(o)).length;
    const fulfilledOrders = eligibleOrders.filter((o) => isOrderFulfilled(o));
    const fulfilledCount = fulfilledOrders.length;
    const fulfilledPercent =
      eligibleCount > 0 ? ((fulfilledCount / eligibleCount) * 100).toFixed(1) : "0.0";

    const now = new Date();
    const todayKey = thaiDateKeyFormatter.format(now);
    const oneHourAgoMs = now.getTime() - 60 * 60 * 1000;

    let fulfilledTodayCount = 0;
    let fulfilledLastHourCount = 0;

    for (const order of fulfilledOrders) {
      const iso = order.deliveryMethod === "shipping" ? order.shippedAtIso : order.pickedUpAtIso;
      if (!iso) continue;
      const dt = new Date(iso);
      if (Number.isNaN(dt.getTime())) continue;
      if (thaiDateKeyFormatter.format(dt) === todayKey) {
        fulfilledTodayCount += 1;
      }
      if (dt.getTime() >= oneHourAgoMs) {
        fulfilledLastHourCount += 1;
      }
    }

    return {
      allReadyCount,
      eligibleCount,
      eligibleShirts,
      readyCount,
      fulfilledCount,
      fulfilledPercent,
      fulfilledTodayCount,
      fulfilledLastHourCount,
      pendingSlipCount,
    };
  }, [orders, channelOrders]);

  // กรองคำสั่งซื้อตามช่องค้นหา (เลขที่คำสั่งซื้อ, ชื่อ, รหัสนักศึกษา, อีเมล, ชื่อ/เบอร์ผู้รับ, เลขพัสดุ)
  const searchedOrders = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return channelOrders;
    return channelOrders.filter(
      (o) =>
        o.orderNumber.toLowerCase().includes(q) ||
        o.studentName.toLowerCase().includes(q) ||
        o.studentId.toLowerCase().includes(q) ||
        (o.studentEmail?.toLowerCase().includes(q) ?? false) ||
        (o.recipientName?.toLowerCase().includes(q) ?? false) ||
        (o.recipientPhone?.toLowerCase().includes(q) ?? false) ||
        (o.trackingNumber?.toLowerCase().includes(q) ?? false) ||
        (o.shippingPostalCode?.toLowerCase().includes(q) ?? false)
    );
  }, [channelOrders, searchQuery]);

  // ยอดส่งมอบ/จัดส่งแยกตามไซซ์ (ตามช่องทางที่เลือก)
  const sizeProgress = useMemo(
    () => calculateSizePickupProgress(channelOrders),
    [channelOrders]
  );

  // ซิงค์ตัวเลข Badge บน Sidebar (ภาพรวม = สลิปรอตรวจ, รับเสื้อ / จัดส่ง = รอรับ/รอจัดส่งทั้งระบบ)
  const navItems = useMemo(
    () =>
      withSuperAdminItem(DEFAULT_ADMIN_NAV_ITEMS, Boolean(admin.isSuperAdmin)).map((item) => {
        if (item.id === "overview") {
          return { ...item, badge: stats.pendingSlipCount, isActive: false };
        }
        if (item.id === "pickup") {
          return {
            ...item,
            badge: stats.allReadyCount,
            badgeBgColor: "#F26522",
            badgeTextColor: "#FFFFFF",
            isActive: true,
          };
        }
        return item;
      }),
    [stats.pendingSlipCount, stats.allReadyCount, admin.isSuperAdmin]
  );

  const selectedOrder = useMemo(
    () => orders.find((o) => o.id === selectedOrderId) ?? null,
    [orders, selectedOrderId]
  );

  // ล็อกการเลื่อนหน้าหลังเมื่อ Bottom Sheet เปิดอยู่บนจอมือถือ/แท็บเล็ต (< 1280px) และรองรับปุ่ม Esc
  useEffect(() => {
    if (typeof window === "undefined") return;
    const mediaQuery = window.matchMedia("(max-width: 1279px)");

    const syncScrollLock = () => {
      if (mediaQuery.matches && isMobileSheetOpen && selectedOrder) {
        document.body.style.overflow = "hidden";
      } else {
        document.body.style.overflow = "";
        if (!mediaQuery.matches && isMobileSheetOpen) {
          setIsMobileSheetOpen(false);
        }
      }
    };

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return;
      if (isSlipModalOpen) {
        setIsSlipModalOpen(false);
      } else if (isMobileSheetOpen) {
        setIsMobileSheetOpen(false);
      }
    };

    syncScrollLock();
    mediaQuery.addEventListener("change", syncScrollLock);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      mediaQuery.removeEventListener("change", syncScrollLock);
      document.removeEventListener("keydown", handleKeyDown);
      document.body.style.overflow = "";
    };
  }, [isMobileSheetOpen, isSlipModalOpen, selectedOrder]);

  const handleSelectOrder = (order: PickupOrderRecord) => {
    setSelectedOrderId(order.id);
    if (typeof window !== "undefined" && window.innerWidth < 1280) {
      setIsMobileSheetOpen(true);
    }
  };

  const renderPickupDetail = (onClosePanel: () => void, embedded = false) => {
    if (!selectedOrder) return null;
    return (
      <PickupDetail
        key={`${selectedOrder.id}-${selectedOrder.trackingNumber ?? ""}-${selectedOrder.shippedAtIso ?? ""}`}
        order={selectedOrder}
        formattedAmount={formatBaht(selectedOrder.amount)}
        isSubmitting={pendingOrderId === selectedOrder.id}
        onMarkPickedUp={() => handleSetPickup(selectedOrder, true)}
        onCancelPickup={() => handleSetPickup(selectedOrder, false)}
        onMarkShipped={(tracking) => handleSetShipping(selectedOrder, true, tracking)}
        onCancelShipping={() => handleSetShipping(selectedOrder, false)}
        onViewSlip={() => setIsSlipModalOpen(true)}
        onClose={onClosePanel}
        embedded={embedded}
      />
    );
  };

  const handleSetPickup = (order: PickupOrderRecord, pickedUp: boolean) => {
    setPendingOrderId(order.id);
    startTransition(async () => {
      const result = await setOrderPickupStatus(order.id, pickedUp);
      setPendingOrderId(null);
      if (!result.ok) {
        if (result.error === "notVerified") {
          window.alert("คำสั่งซื้อนี้ยังไม่ได้อนุมัติสลิป จึงยังไม่สามารถบันทึกการรับเสื้อได้");
        } else if (result.error === "notPickupOrder") {
          window.alert("คำสั่งซื้อนี้เป็นแบบจัดส่งพัสดุ ไม่สามารถบันทึกรับเสื้อหน้างานได้");
        } else {
          window.alert("บันทึกสถานะการรับเสื้อไม่สำเร็จ กรุณาลองใหม่อีกครั้ง");
        }
        return;
      }

      const nextIso = result.pickedUpAt;
      const nextDate = nextIso ? new Date(nextIso) : null;
      const pickedUpTimeText = nextDate ? `${thaiTimeFormatter.format(nextDate)} น.` : undefined;
      const pickedUpDateTimeText = nextDate ? thaiDateTimeFormatter.format(nextDate) : undefined;

      setOrders((prev) =>
        prev.map((item) =>
          item.id === order.id
            ? {
                ...item,
                pickedUpAtIso: nextIso,
                pickedUpTimeText,
                pickedUpDateTimeText,
              }
            : item
        )
      );
    });
  };

  const handleSetShipping = (
    order: PickupOrderRecord,
    shipped: boolean,
    trackingNumber?: string
  ) => {
    setPendingOrderId(order.id);
    startTransition(async () => {
      const result = await setOrderShippingStatus(order.id, shipped, trackingNumber);
      setPendingOrderId(null);
      if (!result.ok) {
        if (result.error === "notVerified") {
          window.alert("คำสั่งซื้อนี้ยังไม่ได้อนุมัติสลิป จึงยังไม่สามารถบันทึกจัดส่งพัสดุได้");
        } else if (result.error === "notShippingOrder") {
          window.alert("คำสั่งซื้อนี้เป็นแบบรับหน้างาน ไม่สามารถบันทึกจัดส่งพัสดุได้");
        } else if (result.error === "trackingRequired") {
          window.alert("กรุณากรอกเลขพัสดุก่อนยืนยันการจัดส่ง");
        } else if (result.error === "trackingTooLong") {
          window.alert("เลขพัสดุยาวเกินไป (ไม่เกิน 64 ตัวอักษร)");
        } else {
          window.alert("บันทึกสถานะจัดส่งพัสดุไม่สำเร็จ กรุณาลองใหม่อีกครั้ง");
        }
        return;
      }

      const nextIso = result.shippedAt;
      const nextDate = nextIso ? new Date(nextIso) : null;
      const shippedTimeText = nextDate ? `${thaiTimeFormatter.format(nextDate)} น.` : undefined;
      const shippedDateTimeText = nextDate ? thaiDateTimeFormatter.format(nextDate) : undefined;

      setOrders((prev) =>
        prev.map((item) =>
          item.id === order.id
            ? {
                ...item,
                shippedAtIso: nextIso,
                trackingNumber: result.trackingNumber,
                shippedTimeText,
                shippedDateTimeText,
              }
            : item
        )
      );
    });
  };

  const isSelectedPdf = selectedOrder?.slipMimeType === "application/pdf";

  const adminNav = (
    <AdminNav
      activeId="pickup"
      adminBadgeText={admin.isSuperAdmin ? "ระบบหลังบ้าน · Super Admin" : "ระบบหลังบ้าน · Admin"}
      adminBadgeTone={admin.isSuperAdmin ? "gold" : "default"}
      navItems={navItems}
      user={{
        name: admin.name,
        email: admin.email,
        avatarInitial: admin.name.charAt(0),
        avatarBg: "#800020",
      }}
      logoutHref=""
      onLogout={() => startTransition(() => logout())}
    />
  );

  return (
    <div className="flex min-h-dvh bg-page">
      {/* Sidebar เมนูระบบหลังบ้าน — แสดงเฉพาะจอตั้งแต่ lg (1024px) */}
      {/* แถบสีขาวติดจอด้านหลังเมนู: iPad เลื่อนจนสุดแล้วหน้าเด้ง จะไม่เห็นพื้นสีครีมโผล่ใต้เมนู */}
      <div aria-hidden="true" className="pointer-events-none fixed inset-y-0 left-0 z-0 hidden w-[225px] border-r border-line bg-white lg:block" />
      <div className="sticky top-0 hidden h-dvh shrink-0 z-20 lg:block">{adminNav}</div>

      {/* มือถือ/แท็บเล็ต: เมนูเลื่อนออกมาจากซ้าย */}
      {menuOpen && (
        <div
          className="fixed inset-0 z-50 lg:hidden"
          role="dialog"
          aria-modal="true"
          aria-label="เมนูระบบหลังบ้าน"
        >
          <div className="absolute inset-0 bg-black/40" onClick={() => setMenuOpen(false)} />
          <div
            className="relative h-full w-fit overflow-y-auto bg-white shadow-xl"
            onClick={(event) => {
              if ((event.target as HTMLElement).closest("a")) setMenuOpen(false);
            }}
          >
            {adminNav}
            <button
              type="button"
              onClick={() => setMenuOpen(false)}
              aria-label="ปิดเมนู"
              className="absolute right-3 top-3 flex size-9 items-center justify-center rounded-full text-ink-soft hover:bg-burgundy-tint hover:text-burgundy cursor-pointer"
            >
              <svg
                viewBox="0 0 16 16"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                className="size-4"
                aria-hidden="true"
              >
                <path d="M4 4l8 8M12 4l-8 8" />
              </svg>
            </button>
          </div>
        </div>
      )}

      {/* พื้นที่เนื้อหาหลัก (Main Content Area) */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* แถบบนสำหรับมือถือ/แท็บเล็ต */}
        <div className="sticky top-0 z-30 flex h-16 items-center justify-between border-b border-line bg-white px-4 lg:hidden">
          <div className="flex min-w-0 items-center gap-3">
            <div className="relative h-9 w-[140px] shrink-0">
              <Image
                src="/ENGi Lettermark-TH-Burgundy.png"
                alt="สำนักวิชาวิศวกรรมศาสตร์ มทส."
                fill
                sizes="140px"
                className="object-contain object-left"
                priority
              />
            </div>
            <span className={`truncate rounded-[6px] px-2 py-0.5 text-[12px] font-semibold ${admin.isSuperAdmin ? "bg-gold-soft text-gold-deep ring-1 ring-gold/60" : "bg-burgundy-tint text-burgundy"}`}>
              {admin.isSuperAdmin ? "Super Admin" : "Admin"}
            </span>
          </div>
          <button
            type="button"
            onClick={() => setMenuOpen(true)}
            aria-label="เปิดเมนู"
            aria-expanded={menuOpen}
            className="flex size-10 shrink-0 items-center justify-center rounded-[10px] border border-line text-ink hover:bg-page cursor-pointer"
          >
            <svg
              viewBox="0 0 20 20"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.8"
              strokeLinecap="round"
              className="size-5"
              aria-hidden="true"
            >
              <path d="M3 5h14M3 10h14M3 15h14" />
            </svg>
          </button>
        </div>

        <main className="flex-1 px-4 sm:px-8 lg:px-10 py-6 sm:py-8 max-w-7xl w-full">
          {/* 1. Top Header Bar (หัวข้อหน้า + ปุ่มส่งออก Excel) */}
          <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4 pb-6 border-b border-line">
            <div className="flex flex-col gap-1">
              <h1 className="font-heading font-semibold text-[24px] sm:text-[28px] leading-[32px] sm:leading-[36px] text-ink">
                การรับเสื้อและจัดส่งพัสดุ
              </h1>
              <p className="font-sans text-[15px] leading-[24px] text-ink-soft">
                จัดการการส่งมอบเสื้อหน้างานและบันทึกเลขพัสดุสำหรับคำสั่งซื้อจัดส่ง
              </p>
            </div>

            <ExportExcelButton />
          </div>

          {/* 1.5 Channel Filter Switcher (ทั้งหมด / รับหน้างาน / จัดส่งพัสดุ) */}
          <div className="mt-5 flex flex-wrap items-center gap-2" role="tablist" aria-label="กรองตามช่องทางการรับเสื้อ">
            {(
              [
                { id: "all", label: `ทั้งหมด (${channelCounts.all})` },
                { id: "pickup", label: `รับหน้างาน (${channelCounts.pickup})` },
                { id: "shipping", label: `จัดส่งพัสดุ (${channelCounts.shipping})` },
              ] as const
            ).map((ch) => {
              const active = channelFilter === ch.id;
              return (
                <button
                  key={ch.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setChannelFilter(ch.id)}
                  className={`rounded-full px-4 py-1.5 font-sans text-[13px] font-semibold transition-colors cursor-pointer ${
                    active
                      ? "bg-burgundy text-white shadow-[0_6px_14px_-8px_rgba(128,0,32,0.7)]"
                      : "border border-line bg-white text-ink-soft hover:border-burgundy/40 hover:text-burgundy"
                  }`}
                >
                  {ch.label}
                </button>
              );
            })}
          </div>

          {/* 2. KPI Summary Row (ใช้ AdminCard เดิมทั้ง 4 การ์ด) */}
          <div className="mt-5 grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
            <AdminCard
              title="มีสิทธิ์รับ/จัดส่งทั้งหมด"
              value={stats.eligibleCount}
              unit="รายการ"
              subtext={`ชำระเงินอนุมัติแล้ว (รวม ${stats.eligibleShirts} ตัว)`}
            />
            <AdminCard
              title="รอรับ / รอจัดส่ง"
              value={stats.readyCount}
              unit="รายการ"
              subtext={
                channelFilter === "shipping"
                  ? "พร้อมแพ็กจัดส่งพัสดุ"
                  : channelFilter === "pickup"
                    ? "พร้อมส่งมอบหน้างาน"
                    : "รอดำเนินการส่งมอบ"
              }
              subtextColor="#A67436"
            />
            <AdminCard
              title="ส่งมอบ / จัดส่งแล้ว"
              value={stats.fulfilledCount}
              unit="รายการ"
              subtext={`${stats.fulfilledPercent}% ดำเนินการสำเร็จ`}
              subtextColor="#16794C"
            />
            <AdminCard
              title="ดำเนินการวันนี้"
              value={stats.fulfilledTodayCount}
              unit="รายการ"
              subtext={`+${stats.fulfilledLastHourCount} รายการในชั่วโมงล่าสุด`}
            />
          </div>

          {/* 3. Split Workspace Container: คอลัมน์ซ้าย (ตาราง + สต็อกไซซ์) | คอลัมน์ขวา (แผงส่งมอบเสื้อ) */}
          <div className="mt-6 flex flex-col xl:flex-row items-start gap-[20px] w-full">
            {/* คอลัมน์ซ้าย */}
            <div className="flex flex-col gap-[18px] flex-1 w-full min-w-0">
              <PickupOrderTable
                orders={searchedOrders}
                selectedOrderId={selectedOrderId ?? undefined}
                searchQuery={searchQuery}
                onSearchChange={setSearchQuery}
                onSelectOrder={handleSelectOrder}
              />

              {/* การ์ดยอดรับเสื้อแยกตามไซซ์ (เช็กสต็อกหน้างาน) */}
              <section className="box-border flex flex-col items-start p-[20px] gap-[12px] w-full bg-white border border-line rounded-[16px] shadow-card">
                <div className="flex flex-row justify-between items-center w-full">
                  <h2 className="font-heading font-semibold text-[16px] leading-[24px] text-ink m-0">
                    ยอดรับเสื้อแยกตามไซซ์ (เช็กสต็อกหน้างาน)
                  </h2>
                  <span className="font-sans font-medium text-[12px] leading-[18px] text-muted">
                    ส่งมอบแล้ว {sizeProgress.totalPickedUpShirts} / {sizeProgress.totalEligibleShirts} ตัว
                  </span>
                </div>

                {sizeProgress.items.map((item) => {
                  const percent =
                    item.total === 0
                      ? 0
                      : Math.min(100, Math.round((item.pickedUp / item.total) * 100));

                  return (
                    <div
                      key={item.size}
                      className="flex flex-row items-center gap-[12px] w-full h-[20px]"
                    >
                      <div className="w-[32px] shrink-0">
                        <span className="font-sans font-semibold text-[13px] leading-[20px] text-ink">
                          {item.size}
                        </span>
                      </div>

                      <div className="flex-1 h-[10px] bg-surface-sunken rounded-full overflow-hidden">
                        <div
                          className="h-[10px] bg-burgundy rounded-full transition-all duration-300 ease-out"
                          style={{ width: `${percent}%` }}
                        />
                      </div>

                      <div className="w-[64px] shrink-0 text-right">
                        <span className="font-sans font-semibold text-[12px] leading-[18px] text-ink">
                          {item.pickedUp} / {item.total}
                        </span>
                      </div>
                    </div>
                  );
                })}
              </section>
            </div>

            {/* คอลัมน์ขวา: แผงส่งมอบเสื้อ (แสดงเฉพาะจอคอมพิวเตอร์ >= 1280px; จอเล็กกว่าใช้ Bottom Sheet ด้านล่าง) */}
            <div className="hidden xl:block w-[348px] shrink-0 xl:sticky xl:top-6">
              {selectedOrder ? (
                renderPickupDetail(() => setSelectedOrderId(null))
              ) : (
                <div className="box-border flex flex-col items-center justify-center p-[24px] gap-[12px] w-full min-h-[300px] bg-white border border-line rounded-[16px] text-center shadow-card">
                  <div className="w-12 h-12 rounded-full bg-burgundy-tint text-burgundy flex items-center justify-center">
                    <svg
                      width="22"
                      height="22"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="1.8"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    >
                      <path d="M21 8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16Z" />
                      <path d="m3.3 7 8.7 5 8.7-5" />
                      <path d="M12 22V12" />
                    </svg>
                  </div>
                  <p className="font-sans text-[14px] leading-[22px] text-ink-faint">
                    คลิกเลือกคำสั่งซื้อในตารางเพื่อตรวจสอบไซซ์เสื้อและกดส่งมอบเสื้อ
                  </p>
                </div>
              )}
            </div>
          </div>
        </main>
      </div>

      {/* Bottom Sheet แผงส่งมอบเสื้อสำหรับหน้าจอมือถือ/แท็บเล็ต (< 1280px) */}
      {isMobileSheetOpen && selectedOrder && (
        <div
          className="fixed inset-0 z-40 flex items-end justify-center bg-black/40 xl:hidden"
          role="dialog"
          aria-modal="true"
          aria-label={`ส่งมอบเสื้อ ${selectedOrder.orderNumber}`}
          onClick={() => setIsMobileSheetOpen(false)}
        >
          <div
            className="flex max-h-[85dvh] w-full max-w-[540px] flex-col overflow-hidden rounded-t-2xl bg-white shadow-xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mx-auto mt-2.5 mb-1 h-1 w-10 shrink-0 rounded-full bg-line-strong" aria-hidden="true" />
            <div className="overflow-y-auto overscroll-contain pb-[env(safe-area-inset-bottom)]">
              {renderPickupDetail(() => setIsMobileSheetOpen(false), true)}
            </div>
          </div>
        </div>
      )}

      {/* Modal ดูหลักฐานการชำระเงิน (สลิป) */}
      {isSlipModalOpen && selectedOrder && (
        <div
          className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => setIsSlipModalOpen(false)}
        >
          <div
            className="bg-white rounded-[16px] p-6 max-w-md w-full flex flex-col gap-4 shadow-xl border border-line"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <div>
                <h3 className="font-heading font-semibold text-[18px] text-ink">
                  หลักฐานการชำระเงิน {selectedOrder.orderNumber}
                </h3>
                <p className="font-sans text-[13px] text-ink-soft">
                  {selectedOrder.studentName} ({selectedOrder.studentId})
                </p>
              </div>
              <button
                type="button"
                onClick={() => setIsSlipModalOpen(false)}
                className="w-8 h-8 rounded-full hover:bg-surface-sunken flex items-center justify-center text-ink-soft cursor-pointer border-0"
              >
                ✕
              </button>
            </div>

            {selectedOrder.slipUrl && isSelectedPdf ? (
              <iframe
                src={selectedOrder.slipUrl}
                title="ไฟล์สลิป PDF"
                className="w-full h-[460px] rounded-[12px] border border-line"
              />
            ) : selectedOrder.slipUrl ? (
              <div className="relative w-full h-[460px] bg-surface-sunken rounded-[12px] overflow-hidden border border-line">
                <Image
                  src={selectedOrder.slipUrl}
                  alt="หลักฐานการชำระเงิน"
                  fill
                  unoptimized
                  className="object-contain"
                />
              </div>
            ) : (
              <div className="flex flex-col items-center justify-center w-full h-[260px] bg-surface-sunken border border-line rounded-[12px] text-muted font-sans text-[14px]">
                ไม่พบไฟล์สลิปของคำสั่งซื้อนี้
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

