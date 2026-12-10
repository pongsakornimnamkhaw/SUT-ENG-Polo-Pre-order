"use client";

// หน้าจัดการสำหรับเจ้าหน้าที่ (Dashboard) — ข้อมูลส่งมาจาก page.tsx ที่ดึงจากฐานข้อมูล
import { useEffect, useMemo, useState, useTransition } from "react";
import Image from "next/image";
import { useRouter } from "next/navigation";
import AdminNav, { getAdminNavItemsForRole } from "@/components/AdminNav";
import type { UserPermissionRole } from "@/lib/permissions";
import AdminCard from "@/components/AdminCard";
import AdminOrderTable, {
  type AdminOrderHistoryItem,
  type AdminOrderRecord,
} from "@/components/AdminOrderTable";
import AdminDetail from "@/components/AdminDetail";
import ExportExcelButton from "@/components/ExportExcelButton";
import { parseSizeQuantityText, SIZES, type Size } from "@/lib/pricing";
import { MAX_REJECTION_REASON_LENGTH } from "@/lib/product";
import { setOrderStatus } from "@/server/actions/orders";
import { logout } from "@/server/actions/auth";

const REJECTION_PRESETS = [
  "ยอดเงินในสลิปไม่ตรงกับคำสั่งซื้อ",
  "ภาพสลิปไม่ชัดเจนหรืออ่านข้อมูลไม่ได้",
  "ชื่อบัญชีปลายทางไม่ถูกต้อง",
  "วันเวลาโอนไม่ตรงกับหลักฐาน",
  "สลิปซ้ำกับคำสั่งซื้ออื่น",
] as const;

const BANKS = ["กสิกรไทย", "ไทยพาณิชย์", "กรุงไทย", "กรุงเทพ", "กรุงศรี"];

export type PoloSize = Size;

export interface SizeBreakdownItem {
  size: PoloSize;
  quantity: number;
}

/**
 * แปลงและสรุปยอดจำนวนเสื้อแยกตามไซซ์จากรายการคำสั่งซื้อ
 * พร้อมรองรับการส่งข้อมูลสรุปจาก Backend API โดยตรงในอนาคต
 */
function calculateSizeBreakdown(orders: AdminOrderRecord[]): {
  items: SizeBreakdownItem[];
  totalShirts: number;
  maxQuantity: number;
} {
  const sizeMap = new Map<PoloSize, number>(SIZES.map((size) => [size, 0]));

  orders
    // ไม่นับคำสั่งซื้อที่ข้อมูลไม่ถูกต้องและที่ยกเลิกแล้ว (ใช้ดูยอดสั่งผลิต)
    .filter((o) => o.status !== "rejected" && o.status !== "cancelled")
    .forEach((order) => {
      const parsed = parseSizeQuantityText(order.sizeText);
      if (parsed) {
        sizeMap.set(parsed.size, (sizeMap.get(parsed.size) ?? 0) + parsed.quantity);
      }
    });

  const items: SizeBreakdownItem[] = SIZES.map((size) => ({
    size,
    quantity: sizeMap.get(size) ?? 0,
  }));

  const totalShirts = items.reduce((sum, item) => sum + item.quantity, 0);
  const maxQuantity = Math.max(...items.map((item) => item.quantity), 1);

  return { items, totalShirts, maxQuantity };
}

function formatBaht(val: string | number) {
  const num = Number(val);
  if (Number.isNaN(num)) return `${val} บาท`;
  return `${num.toLocaleString("en-US", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })} บาท`;
}

function getOrderSlipMeta(order: AdminOrderRecord) {
  const numId = parseInt(order.id.replace(/\D/g, ""), 10) || 1;
  const bankName = order.bankName ?? BANKS[(numId - 1) % BANKS.length];
  const day = String(Math.max(1, 8 - Math.floor((numId - 1) / 4))).padStart(2, "0");
  const hour = String(9 + ((numId * 2) % 12)).padStart(2, "0");
  const min = String((numId * 13) % 60).padStart(2, "0");
  const transferDateTime = order.transferDateTime ?? `${day}/11/2569 ${hour}:${min}`;
  const expectedNum = Number(order.amount || 0);
  const enteredNum =
    order.enteredAmount !== undefined ? Number(order.enteredAmount) : expectedNum;
  const isAmountMatched =
    order.isAmountMatched !== undefined
      ? order.isAmountMatched
      : expectedNum === enteredNum;

  return {
    bankName,
    transferDateTime,
    expectedNum,
    enteredNum,
    isAmountMatched,
  };
}

type AdminDashboardProps = {
  initialOrders: AdminOrderRecord[];
  admin: { name: string; email: string; permissionRole: UserPermissionRole };
};

export default function AdminDashboard({ initialOrders, admin }: AdminDashboardProps) {
  const router = useRouter();
  const [orderOverrides, setOrderOverrides] = useState<{
    base: AdminOrderRecord[];
    items: Record<string, Partial<AdminOrderRecord>>;
  }>({ base: initialOrders, items: {} });
  const orders = useMemo(() => {
    const activeItems = orderOverrides.base === initialOrders ? orderOverrides.items : {};
    return initialOrders.map((order) =>
      activeItems[order.id] ? { ...order, ...activeItems[order.id] } : order
    );
  }, [initialOrders, orderOverrides]);
  const patchOrder = (orderId: string, patch: Partial<AdminOrderRecord>) => {
    setOrderOverrides((prev) => {
      const baseItems = prev.base === initialOrders ? prev.items : {};
      return {
        base: initialOrders,
        items: { ...baseItems, [orderId]: { ...baseItems[orderId], ...patch } },
      };
    });
  };
  const [selectedOrderId, setSelectedOrderId] = useState<string | null>(
    initialOrders[0]?.id ?? null
  );
  // กำลังบันทึกสถานะไปที่ฐานข้อมูล (ปุ่มอนุมัติ/ปฏิเสธจะขึ้น "กำลังดำเนินการ...")
  const [pendingAction, setPendingAction] = useState<"verified" | "rejected" | null>(null);
  const [, startTransition] = useTransition();
  const [isZoomModalOpen, setIsZoomModalOpen] = useState<boolean>(false);
  const [previewHistorySlip, setPreviewHistorySlip] = useState<
    Extract<AdminOrderHistoryItem, { kind: "slip" }> | null
  >(null);
  const [isMobileSheetOpen, setIsMobileSheetOpen] = useState<boolean>(false);
  // เมนูเลื่อนออกมาบนมือถือ/แท็บเล็ต
  const [menuOpen, setMenuOpen] = useState(false);
  // สถานะของ Modal ปฏิเสธสลิป (บังคับกรอกเหตุผลทุกครั้ง)
  const [rejectingOrder, setRejectingOrder] = useState<AdminOrderRecord | null>(null);
  const [rejectReason, setRejectReason] = useState<string>("");
  const [rejectError, setRejectError] = useState<string>("");

  // คำนวณสถิติรวมแบบ Real-time ตามข้อมูลปัจจุบัน
  const stats = useMemo(() => {
    const totalCount = orders.length;
    const pendingCount = orders.filter((o) => o.status === "pending").length;
    const verifiedCount = orders.filter((o) => o.status !== "pending").length;
    const approvedCount = orders.filter((o) => o.status === "verified").length;
    const totalRevenue = orders
      .filter((o) => o.status === "verified")
      .reduce((sum, o) => sum + Number(o.amount || 0), 0);

    return {
      totalCount,
      pendingCount,
      verifiedCount,
      approvedCount,
      totalRevenue,
    };
  }, [orders]);

  // คำนวณยอดสั่งแยกตามไซซ์ (ใช้สั่งผลิต) ให้สัมพันธ์กับข้อมูลคำสั่งซื้อปัจจุบัน
  const sizeBreakdown = useMemo(() => calculateSizeBreakdown(orders), [orders]);

  // ซิงค์ตัวเลข Badge บน Sidebar (เมนูภาพรวม + เมนูรับเสื้อ / จัดส่ง)
  const readyPickupCount = useMemo(
    () =>
      orders.filter(
        (o) =>
          o.status === "verified" &&
          (o.deliveryMethod === "shipping" ? !o.shippedAtIso : !o.pickedUpAtIso)
      ).length,
    [orders]
  );

  const navItems = useMemo(
    () =>
      getAdminNavItemsForRole(admin.permissionRole, {
        pending: stats.pendingCount,
        ready: readyPickupCount,
      }),
    [stats.pendingCount, readyPickupCount, admin.permissionRole]
  );
  const isSuperAdmin = admin.permissionRole === "super_admin";

  // รายการคำสั่งซื้อที่กำลังถูกเลือกแสดงใน AdminDetail
  const selectedOrder = useMemo(
    () => orders.find((o) => o.id === selectedOrderId) ?? null,
    [orders, selectedOrderId]
  );

  const selectedMeta = useMemo(
    () => (selectedOrder ? getOrderSlipMeta(selectedOrder) : null),
    [selectedOrder]
  );

  // บันทึกสถานะอนุมัติลงฐานข้อมูล แล้วอัปเดตตารางบนหน้าจอเมื่อสำเร็จ
  const handleApproveOrder = (order: AdminOrderRecord) => {
    setPendingAction("verified");
    startTransition(async () => {
      const result = await setOrderStatus(order.id, "verified", undefined, order.latestSlipId ?? null);
      setPendingAction(null);
      if (!result.ok) {
        if (result.error === "slipChanged") {
          window.alert("นักศึกษาเพิ่งอัปเดตสลิปหรือข้อมูลการโอนใหม่ ระบบจะโหลดข้อมูลล่าสุดให้ตรวจสอบอีกครั้ง");
          router.refresh();
        } else if (result.error === "cancelled") {
          window.alert("นักศึกษายกเลิกคำสั่งซื้อนี้แล้ว จึงอนุมัติไม่ได้");
          router.refresh();
        } else {
          window.alert("บันทึกสถานะไม่สำเร็จ กรุณาลองใหม่อีกครั้ง");
        }
        return;
      }
      patchOrder(order.id, { status: "verified", statusLabel: "ตรวจสอบเสร็จสิ้น", rejectionReason: null });
      router.refresh();
    });
  };

  // เปิด Modal กรอกเหตุผลเมื่อกด "ปฏิเสธสลิป"
  const openRejectModal = (order: AdminOrderRecord) => {
    setRejectingOrder(order);
    setRejectReason("");
    setRejectError("");
  };

  const closeRejectModal = () => {
    if (pendingAction === "rejected") return;
    setRejectingOrder(null);
    setRejectReason("");
    setRejectError("");
  };

  // ยืนยันการปฏิเสธสลิปพร้อมเหตุผล
  const handleConfirmReject = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!rejectingOrder || pendingAction === "rejected") return;

    const trimmed = rejectReason.trim();
    if (!trimmed) {
      setRejectError("กรุณาระบุเหตุผลที่ปฏิเสธสลิป");
      return;
    }
    if (trimmed.length > MAX_REJECTION_REASON_LENGTH) {
      setRejectError(`เหตุผลต้องไม่เกิน ${MAX_REJECTION_REASON_LENGTH} ตัวอักษร`);
      return;
    }

    const targetOrder = rejectingOrder;
    setRejectError("");
    setPendingAction("rejected");
    startTransition(async () => {
      const result = await setOrderStatus(targetOrder.id, "rejected", trimmed, targetOrder.latestSlipId ?? null);
      setPendingAction(null);
      if (!result.ok) {
        if (result.error === "slipChanged") {
          setRejectingOrder(null);
          setRejectReason("");
          setRejectError("");
          window.alert("นักศึกษาเพิ่งอัปเดตสลิปหรือข้อมูลการโอนใหม่ ระบบจะโหลดข้อมูลล่าสุดให้ตรวจสอบอีกครั้ง");
          router.refresh();
        } else if (result.error === "reasonRequired") {
          setRejectError("กรุณาระบุเหตุผลที่ปฏิเสธสลิป");
        } else if (result.error === "cancelled") {
          setRejectError("นักศึกษายกเลิกคำสั่งซื้อนี้แล้ว");
        } else if (result.error === "reasonTooLong") {
          setRejectError(`เหตุผลต้องไม่เกิน ${MAX_REJECTION_REASON_LENGTH} ตัวอักษร`);
        } else {
          setRejectError("บันทึกสถานะไม่สำเร็จ กรุณาลองใหม่อีกครั้ง");
        }
        return;
      }
      patchOrder(targetOrder.id, {
        status: "rejected",
        statusLabel: "ข้อมูลไม่ถูกต้อง",
        rejectionReason: trimmed,
      });
      setRejectingOrder(null);
      setRejectReason("");
      setRejectError("");
      router.refresh();
    });
  };

  const isSelectedPdf = selectedOrder?.slipMimeType === "application/pdf";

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
      if (isZoomModalOpen) {
        setIsZoomModalOpen(false);
        setPreviewHistorySlip(null);
      } else if (rejectingOrder) {
        if (pendingAction !== "rejected") {
          setRejectingOrder(null);
          setRejectReason("");
          setRejectError("");
        }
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
  }, [isMobileSheetOpen, isZoomModalOpen, pendingAction, rejectingOrder, selectedOrder]);

  const handleSelectOrder = (order: AdminOrderRecord) => {
    setSelectedOrderId(order.id);
    if (typeof window !== "undefined" && window.innerWidth < 1280) {
      setIsMobileSheetOpen(true);
    }
  };

  const activeZoomUrl = previewHistorySlip ? previewHistorySlip.slipUrl : selectedOrder?.slipUrl;
  const activeZoomMime = previewHistorySlip
    ? previewHistorySlip.slipMimeType
    : selectedOrder?.slipMimeType;
  const isZoomPdf = activeZoomMime === "application/pdf";

  const renderAdminDetail = (onClosePanel: () => void, embedded = false) => {
    if (!selectedOrder || !selectedMeta) return null;
    return (
      <AdminDetail
        key={selectedOrder.id}
        orderNumber={selectedOrder.orderNumber}
        studentName={selectedOrder.studentName}
        studentId={selectedOrder.studentId}
        studentEmail={selectedOrder.studentEmail}
        isExternal={selectedOrder.isExternal}
        history={selectedOrder.history}
        onPreviewHistorySlip={(item) => {
          setPreviewHistorySlip(item);
          setIsZoomModalOpen(true);
        }}
        slipImageUrl={isSelectedPdf ? undefined : selectedOrder.slipUrl}
        customSlipPreview={
          isSelectedPdf ? (
            <a
              href={selectedOrder.slipUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="flex h-[220px] sm:h-[300px] w-full flex-col items-center justify-center gap-2 rounded-[6px] border border-line bg-surface-sunken text-sm font-semibold text-burgundy hover:underline"
            >
              <span className="text-3xl" aria-hidden="true">📄</span>
              เปิดไฟล์สลิป (PDF)
            </a>
          ) : undefined
        }
        expectedAmount={formatBaht(selectedMeta.expectedNum)}
        enteredAmount={formatBaht(selectedMeta.enteredNum)}
        transferDateTime={selectedMeta.transferDateTime}
        bankName={selectedMeta.bankName}
        deliveryMethod={selectedOrder.deliveryMethod}
        shippingFee={selectedOrder.shippingFee}
        recipientName={selectedOrder.recipientName}
        recipientPhone={selectedOrder.recipientPhone}
        shippingAddress={selectedOrder.shippingAddress}
        shippingPostalCode={selectedOrder.shippingPostalCode}
        isAmountMatched={selectedMeta.isAmountMatched}
        rejectionReason={selectedOrder.rejectionReason}
        duplicateSlipOrderNumbers={selectedOrder.duplicateSlipOrderNumbers}
        disabled={selectedOrder.status !== "pending"}
        approveLabel={
          selectedOrder.status === "verified"
            ? "อนุมัติแล้ว"
            : selectedOrder.status === "cancelled"
              ? "นักศึกษายกเลิกแล้ว"
              : "อนุมัติการชำระเงิน"
        }
        rejectLabel={
          selectedOrder.status === "rejected"
            ? "ปฏิเสธแล้ว"
            : "ปฏิเสธสลิป"
        }
        isApproving={pendingAction === "verified"}
        isRejecting={pendingAction === "rejected"}
        onApprove={() => handleApproveOrder(selectedOrder)}
        onReject={() => openRejectModal(selectedOrder)}
        onZoomClick={() => {
          setPreviewHistorySlip(null);
          setIsZoomModalOpen(true);
        }}
        onClose={onClosePanel}
        embedded={embedded}
      />
    );
  };

  // เมนูเดียวกัน ใช้ทั้งแถบด้านข้าง (จอใหญ่) และเมนูเลื่อนออกมา (มือถือ)
  const adminNav = (
    <AdminNav
      activeId="overview"
      adminBadgeText={isSuperAdmin ? "ระบบหลังบ้าน · Super Admin" : "ระบบหลังบ้าน · Finance Admin"}
      adminBadgeTone={isSuperAdmin ? "gold" : "default"}
      navItems={navItems}
      user={{ name: admin.name, email: admin.email, avatarInitial: admin.name.charAt(0), avatarBg: "#800020" }}
      // logoutHref ว่าง = ใช้ปุ่มแทนลิงก์ แล้วเรียก logout() บนเซิร์ฟเวอร์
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

      {/* มือถือ/แท็บเล็ต: เมนูเลื่อนออกมาจากซ้าย กดพื้นที่มืดหรือกดลิงก์ในเมนู = ปิด */}
      {menuOpen && (
        <div className="fixed inset-0 z-50 lg:hidden" role="dialog" aria-modal="true" aria-label="เมนูระบบหลังบ้าน">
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
              <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" className="size-4" aria-hidden="true">
                <path d="M4 4l8 8M12 4l-8 8" />
              </svg>
            </button>
          </div>
        </div>
      )}

      {/* พื้นที่เนื้อหาหลัก (Main Content Area) */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* แถบบนสำหรับมือถือ/แท็บเล็ต: โลโก้ + ปุ่มเปิดเมนู */}
        <div className="sticky top-0 z-30 flex h-16 items-center justify-between border-b border-line bg-white px-4 lg:hidden">
          <div className="flex min-w-0 items-center gap-3">
            <div className="relative h-9 w-[140px] shrink-0">
              <Image src="/ENGi Lettermark-TH-Burgundy.png" alt="สำนักวิชาวิศวกรรมศาสตร์ มทส." fill sizes="140px" className="object-contain object-left" priority />
            </div>
            <span className={`truncate rounded-[6px] px-2 py-0.5 text-[12px] font-semibold ${isSuperAdmin ? "bg-gold-soft text-gold-deep ring-1 ring-gold/60" : "bg-burgundy-tint text-burgundy"}`}>{isSuperAdmin ? "Super Admin" : "Finance Admin"}</span>
          </div>
          <button
            type="button"
            onClick={() => setMenuOpen(true)}
            aria-label="เปิดเมนู"
            aria-expanded={menuOpen}
            className="flex size-10 shrink-0 items-center justify-center rounded-[10px] border border-line text-ink hover:bg-page cursor-pointer"
          >
            <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" className="size-5" aria-hidden="true">
              <path d="M3 5h14M3 10h14M3 15h14" />
            </svg>
          </button>
        </div>

        <main className="flex-1 px-4 sm:px-8 lg:px-10 py-6 sm:py-8 max-w-7xl w-full">
          {/* Header ด้านบนของหน้า Admin + ปุ่มส่งออก Excel */}
          <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4 pb-6 border-b border-line">
            <div className="flex flex-col gap-1">
              <h1 className="font-heading font-semibold text-[24px] sm:text-[28px] leading-[32px] sm:leading-[36px] text-ink">
                ตรวจสลิปและการชำระเงิน
              </h1>
              <p className="font-sans text-[15px] leading-[24px] text-ink-soft">
                ตรวจสอบหลักฐานการโอนเงิน อนุมัติคำสั่งซื้อ และดูยอดสั่งจองเสื้อโปโล สำนักวิชาวิศวกรรมศาสตร์ มทส.
              </p>
            </div>

            <ExportExcelButton />
          </div>

          {/* การ์ดสรุปสถิติด้านบน (Admin Cards - อัปเดตอัตโนมัติ) */}
          <div className="mt-6 grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
            <AdminCard
              title="คำสั่งซื้อทั้งหมด"
              value={stats.totalCount}
              unit="รายการ"
              subtext="ทั้งหมดในระบบ"
            />
            <AdminCard
              title="สลิปรอตรวจสอบ"
              value={stats.pendingCount}
              unit="รายการ"
              subtext="ต้องตรวจสอบด่วน"
              valueColor="#F26522"
              subtextColor="#F26522"
            />
            <AdminCard
              title="สลิปตรวจสอบแล้ว"
              value={stats.verifiedCount}
              unit="รายการ"
              subtext={`อนุมัติแล้ว ${stats.approvedCount} รายการ`}
              valueColor="#000000"
              subtextColor="#1B7A43"
            />
            <AdminCard
              title="รวม(บาท)"
              value={stats.totalRevenue.toLocaleString("en-US")}
              unit="บาท"
              subtext="ยอดที่อนุมัติแล้ว"
            />
          </div>

          {/* พื้นที่ Master-Detail: ตารางฝั่งซ้าย + แผงตรวจสอบสลิปฝั่งขวา (ขอบล่างเสมอกันทุกสถานะบนจอ xl) */}
          <div className="mt-8 flex flex-col xl:flex-row xl:items-stretch xl:min-h-[576px] gap-[5px] w-full">
            {/* ตารางจัดการคำสั่งซื้อ (บนจอ xl ยืดความสูงให้เท่ากับแผงรายละเอียดด้านขวาพอดี) */}
            <div className="relative flex-1 w-full min-w-0">
              <div className="xl:absolute xl:inset-0 flex">
                <AdminOrderTable
                  orders={orders}
                  selectedOrderId={selectedOrderId ?? undefined}
                  onSelectOrder={handleSelectOrder}
                  className="xl:h-full"
                />
              </div>
            </div>

            {/* แผงตรวจสอบสลิปฝั่งขวา (แสดงเฉพาะจอคอมพิวเตอร์ >= 1280px; จอเล็กกว่าใช้ Bottom Sheet ด้านล่าง) */}
            {selectedOrder && selectedMeta ? (
              <div className="hidden xl:flex w-[530px] 2xl:w-[550px] shrink-0">
                {renderAdminDetail(() => setSelectedOrderId(null))}
              </div>
            ) : (
              <div className="hidden xl:flex box-border flex-col items-center justify-center p-[24px] gap-[12px] w-[530px] 2xl:w-[550px] min-h-[576px] bg-white border border-line rounded-[16px] text-center shadow-card shrink-0">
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
                    <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
                    <polyline points="14 2 14 8 20 8" />
                    <line x1="16" y1="13" x2="8" y2="13" />
                    <line x1="16" y1="17" x2="8" y2="17" />
                  </svg>
                </div>
                <p className="font-sans text-[14px] leading-[22px] text-ink-faint">
                  คลิกเลือกแถวคำสั่งซื้อในตารางเพื่อตรวจสอบสลิปและรายละเอียด
                </p>
              </div>
            )}
          </div>

          {/* การ์ดยอดสั่งแยกตามไซซ์ (ใช้สั่งผลิต) - สัมพันธ์กับข้อมูลคำสั่งซื้อในหน้า Admin */}
          <section className="mt-8 box-border flex flex-col items-start p-[24px] gap-[14px] w-full max-w-[791px] min-h-[299px] bg-white border border-line rounded-[16px] shadow-card">
            {/* แถวหัวข้อ (Height: 27px, Space-between, Items-center) */}
            <div className="flex flex-row justify-between items-center p-0 w-full h-[27px] self-stretch shrink-0">
              <h2 className="font-heading font-semibold text-[18px] leading-[27px] text-ink m-0">
                ยอดสั่งแยกตามไซซ์ (ใช้สั่งผลิต)
              </h2>
              <span className="font-sans font-medium text-[14px] leading-[23px] text-ink-soft">
                รวม {sizeBreakdown.totalShirts} ตัว
              </span>
            </div>

            {/* รายการแถบกราฟจำนวนเสื้อแต่ละไซซ์ (S, M, L, XL, 2XL, 3XL) */}
            {sizeBreakdown.items.map((item) => {
              const barWidthPercent =
                item.quantity === 0
                  ? 0
                  : Math.max((item.quantity / sizeBreakdown.maxQuantity) * 88, 2);

              return (
                <div
                  key={item.size}
                  className="flex flex-row items-center p-0 gap-[12px] w-full h-[23px] self-stretch shrink-0"
                >
                  {/* 1. ชื่อไซซ์ (Width: 40px, IBM Plex Sans Thai 600, 14px, Line-height 23px, #1E1A1B) */}
                  <div className="flex flex-row items-start p-0 w-[40px] h-[23px] shrink-0">
                    <span className="font-sans font-semibold text-[14px] leading-[23px] text-ink">
                      {item.size}
                    </span>
                  </div>

                  {/* 2. แถบพื้นหลัง Progress Bar (Height: 12px, BG: #F3EEEC, Radius: 999px) */}
                  <div className="flex flex-row items-start p-0 flex-1 h-[12px] bg-surface-sunken rounded-full overflow-hidden">
                    <div
                      className="h-[12px] bg-burgundy rounded-full transition-all duration-300 ease-out"
                      style={{ width: `${barWidthPercent}%` }}
                    />
                  </div>

                  {/* 3. จำนวนตัว (Width: 40px, Justify-end, IBM Plex Sans Thai 600, 14px, Line-height 23px, #1E1A1B) */}
                  <div className="flex flex-row justify-end items-start p-0 w-[40px] h-[23px] shrink-0">
                    <span className="font-sans font-semibold text-[14px] leading-[23px] text-ink">
                      {item.quantity}
                    </span>
                  </div>
                </div>
              );
            })}
          </section>
        </main>
      </div>

      {/* Bottom Sheet แผงตรวจสอบสลิปสำหรับหน้าจอมือถือ/แท็บเล็ต (< 1280px) */}
      {isMobileSheetOpen && selectedOrder && selectedMeta && (
        <div
          className="fixed inset-0 z-40 flex items-end justify-center bg-black/40 xl:hidden"
          role="dialog"
          aria-modal="true"
          aria-label={`ตรวจสลิป ${selectedOrder.orderNumber}`}
          onClick={() => setIsMobileSheetOpen(false)}
        >
          <div
            className="flex max-h-[85dvh] w-full max-w-[580px] flex-col overflow-hidden rounded-t-2xl bg-white shadow-xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mx-auto mt-2.5 mb-1 h-1 w-10 shrink-0 rounded-full bg-line-strong" aria-hidden="true" />
            <div className="overflow-y-auto overscroll-contain pb-[env(safe-area-inset-bottom)]">
              {renderAdminDetail(() => setIsMobileSheetOpen(false), true)}
            </div>
          </div>
        </div>
      )}

      {/* Modal กรอกเหตุผลการปฏิเสธสลิป (บังคับกรอกทุกครั้ง) */}
      {rejectingOrder && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="reject-modal-title"
          className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={closeRejectModal}
        >
          <form
            onSubmit={handleConfirmReject}
            className="bg-white rounded-[16px] p-6 max-w-lg w-full flex flex-col gap-4 shadow-xl border border-line"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <h3
                  id="reject-modal-title"
                  className="font-heading font-semibold text-[18px] leading-[27px] text-ink"
                >
                  ปฏิเสธสลิป {rejectingOrder.orderNumber}
                </h3>
                <p className="font-sans text-[13px] leading-[21px] text-ink-soft">
                  {rejectingOrder.studentName} ({rejectingOrder.studentId})
                </p>
              </div>
              <button
                type="button"
                onClick={closeRejectModal}
                disabled={pendingAction === "rejected"}
                aria-label="ปิดหน้าต่าง"
                className="w-8 h-8 rounded-full hover:bg-surface-sunken flex items-center justify-center text-ink-soft cursor-pointer border-0 bg-transparent disabled:opacity-50 disabled:cursor-not-allowed"
              >
                ✕
              </button>
            </div>

            <div className="flex flex-col gap-2">
              <span className="font-sans font-medium text-[13px] text-ink-soft">
                เลือกเหตุผลด่วน
              </span>
              <div className="flex flex-wrap gap-2">
                {REJECTION_PRESETS.map((preset) => {
                  const isSelected = rejectReason.trim() === preset;
                  return (
                    <button
                      key={preset}
                      type="button"
                      disabled={pendingAction === "rejected"}
                      onClick={() => {
                        setRejectReason(preset);
                        setRejectError("");
                      }}
                      className={`px-3 py-1.5 rounded-full text-[12px] font-sans font-medium border transition-colors cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed ${
                        isSelected
                          ? "bg-[#FCE8E6] border-[#B42318] text-[#B42318]"
                          : "bg-page border-line text-ink hover:border-[#B42318]/50"
                      }`}
                    >
                      {preset}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="flex flex-col gap-1.5">
              <div className="flex items-center justify-between">
                <label
                  htmlFor="rejection-reason-input"
                  className="font-sans font-semibold text-[14px] text-ink"
                >
                  เหตุผลที่ปฏิเสธสลิป <span className="text-[#B42318]">*</span>
                </label>
                <span className="font-sans text-[12px] text-ink-faint">
                  {rejectReason.trim().length}/{MAX_REJECTION_REASON_LENGTH}
                </span>
              </div>
              <textarea
                id="rejection-reason-input"
                value={rejectReason}
                onChange={(e) => {
                  setRejectReason(e.target.value);
                  if (rejectError) setRejectError("");
                }}
                maxLength={MAX_REJECTION_REASON_LENGTH}
                rows={4}
                required
                autoFocus
                disabled={pendingAction === "rejected"}
                placeholder="ระบุเหตุผลที่ปฏิเสธสลิป เช่น ยอดโอนไม่ครบ หรือภาพสลิปไม่ชัดเจน..."
                className="w-full rounded-[12px] border border-line bg-white px-3.5 py-2.5 font-sans text-[14px] leading-[22px] text-ink placeholder:text-ink-faint focus:outline-none focus:border-[#B42318] resize-none disabled:bg-page"
              />
              {rejectError && (
                <p role="alert" className="font-sans text-[13px] text-[#B42318] m-0">
                  {rejectError}
                </p>
              )}
            </div>

            <div className="flex flex-row justify-end gap-3 pt-1">
              <button
                type="button"
                onClick={closeRejectModal}
                disabled={pendingAction === "rejected"}
                className="h-[44px] px-5 rounded-[12px] border border-line bg-white font-sans font-semibold text-[14px] text-ink-soft hover:bg-page transition-colors cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
              >
                ยกเลิก
              </button>
              <button
                type="submit"
                disabled={pendingAction === "rejected" || rejectReason.trim().length === 0}
                className="h-[44px] px-5 rounded-[12px] border-0 bg-[#B42318] hover:bg-[#912018] font-sans font-semibold text-[14px] text-white transition-colors cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {pendingAction === "rejected" ? "กำลังดำเนินการ..." : "ยืนยันการปฏิเสธ"}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Modal ดูภาพสลิปขนาดเต็มเมื่อกด "ดูภาพขนาดเต็ม" หรือ "ดูไฟล์" จากประวัติ */}
      {isZoomModalOpen && selectedOrder && selectedMeta && (
        <div
          className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => {
            setIsZoomModalOpen(false);
            setPreviewHistorySlip(null);
          }}
        >
          <div
            className="bg-white rounded-[16px] p-6 max-w-md w-full flex flex-col gap-4 shadow-xl border border-line"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <div>
                <h3 className="font-heading font-semibold text-[18px] text-ink">
                  สลิปโอนเงิน {selectedOrder.orderNumber}
                </h3>
                <p className="font-sans text-[13px] text-ink-soft">
                  {selectedOrder.studentName} ({selectedOrder.studentId})
                  {previewHistorySlip ? ` · ส่งเมื่อ ${previewHistorySlip.createdAtText}` : ""}
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  setIsZoomModalOpen(false);
                  setPreviewHistorySlip(null);
                }}
                className="w-8 h-8 rounded-full hover:bg-surface-sunken flex items-center justify-center text-ink-soft cursor-pointer border-0"
              >
                ✕
              </button>
            </div>

            {activeZoomUrl && isZoomPdf ? (
              <iframe
                src={activeZoomUrl}
                title="ไฟล์สลิป PDF"
                className="w-full h-[460px] rounded-[12px] border border-line"
              />
            ) : activeZoomUrl ? (
              <div className="relative w-full h-[460px] bg-surface-sunken rounded-[12px] overflow-hidden border border-line">
                {/* unoptimized = เบราว์เซอร์โหลดรูปเองพร้อม cookie ล็อกอิน (ระบบย่อรูปของ Next.js ไม่มี cookie จึงโหลดไม่ได้) */}
                <Image
                  src={activeZoomUrl}
                  alt="ภาพสลิปขนาดเต็ม"
                  fill
                  unoptimized
                  className="object-contain"
                />
              </div>
            ) : (
              <div className="flex flex-col items-start pt-[56px] px-6 sm:px-[56px] pb-8 gap-[24px] w-full h-[460px] overflow-hidden bg-surface-sunken border border-line rounded-[12px]">
                <div className="w-[180px] h-[36px] bg-[#1B7A43] rounded-[4px]" />
                <div className="w-[260px] h-[16px] bg-line-strong rounded-[3px]" />
                <div className="w-[180px] h-[16px] bg-line-strong rounded-[3px]" />
                <div className="w-[220px] h-[16px] bg-line-strong rounded-[3px]" />
                <div className="w-[150px] h-[16px] bg-line-strong rounded-[3px]" />
                <div className="w-[240px] h-[16px] bg-line-strong rounded-[3px]" />
                <div className="mt-auto text-[13px] font-sans text-ink-soft">
                  ธนาคาร: {selectedMeta.bankName} · {selectedMeta.transferDateTime} · ยอด{" "}
                  {formatBaht(selectedMeta.enteredNum)}
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}