"use client";

// หน้าจอ Super Admin: 3 แท็บ — บัญชีแอดมิน / ประวัติการทำงาน / แก้ไขคำสั่งซื้อ
// ข้อมูลมาจาก page.tsx (เซิร์ฟเวอร์) เมื่อบันทึกสำเร็จ server action สั่ง revalidate แล้วหน้าจะได้ข้อมูลใหม่เอง
import { useActionState, useEffect, useMemo, useRef, useState, useTransition } from "react";
import Image from "next/image";
import AdminNav, { getAdminNavItemsForRole } from "@/components/AdminNav";
import Status from "@/components/Status";
import Button from "@/components/Button";
import DatePicker from "@/components/DatePicker";
import TimePicker from "@/components/TimePicker";
import { logout } from "@/server/actions/auth";
import {
  changeAdminScope,
  createAdmin,
  removeAdmin,
  updateOrderAsSuperAdmin,
  updateOrderWindow,
  type CreateAdminFormState,
} from "@/server/actions/super-admin";
import type { AdminAccountRow, AdminLogRow, EditableOrderRow, SuperAdminData } from "@/server/queries/super-admin";
import type { AdminAction } from "@/server/db/schema";
import type { AdminScope } from "@/lib/permissions";
import { MAX_QUANTITY, MIN_QUANTITY, SIZES, type Size } from "@/lib/pricing";
import { getOrderWindowState, toBangkokDateTimeLocal, type OrderWindow, type OrderWindowState } from "@/lib/order-window";

type Tab = "admins" | "logs" | "orders" | "window";
type OrderStatus = EditableOrderRow["status"];

// ---------- ข้อความและรูปแบบ ----------

const STATUS_LABEL: Record<OrderStatus, string> = {
  pending: "รอตรวจสอบ",
  verified: "ตรวจสอบเสร็จสิ้น",
  rejected: "ข้อมูลไม่ถูกต้อง",
  cancelled: "ยกเลิกแล้ว",
};

const ACTION_LABEL: Record<AdminAction, string> = {
  order_status_changed: "เปลี่ยนสถานะ",
  order_picked_up: "ส่งมอบเสื้อ",
  order_shipped: "จัดส่งพัสดุ",
  admin_created: "สร้างแอดมิน",
  admin_removed: "ถอนสิทธิ์แอดมิน",
  admin_role_changed: "เปลี่ยนสิทธิ์แอดมิน",
  order_edited: "แก้ไขคำสั่งซื้อ",
  order_window_changed: "ตั้งรอบการจอง",
};

/** สีป้ายของแต่ละการกระทำ (การกระทำของ super admin ใช้สีเลือดหมู แยกจากงานประจำวัน) */
const ACTION_TONE: Record<AdminAction, string> = {
  order_status_changed: "bg-surface-sunken text-ink-soft",
  order_picked_up: "bg-[#E4F3EA] text-[#1B7A43]",
  order_shipped: "bg-[#EAF1FB] text-[#1F4E99]",
  admin_created: "bg-burgundy-tint text-burgundy",
  admin_removed: "bg-[#FCE8E6] text-[#B42318]",
  admin_role_changed: "bg-burgundy-tint text-burgundy",
  order_edited: "bg-[#FFF2D9] text-[#9A5B00]",
  order_window_changed: "bg-[#EAF1FB] text-[#1F4E99]",
};

const SCOPE_LABEL: Record<AdminScope, string> = {
  finance: "Finance Admin (ตรวจสลิป)",
  pickup: "Pickup Admin (รับเสื้อ/จัดส่ง)",
};

const SCOPE_SHORT_LABEL: Record<AdminScope, string> = {
  finance: "Finance Admin",
  pickup: "Pickup Admin",
};

const FIELD_LABEL: Record<string, string> = {
  size: "ไซซ์",
  quantity: "จำนวน",
  totalAmount: "ยอดรวม",
  status: "สถานะ",
  rejectionReason: "เหตุผลที่ปฏิเสธ",
  pickedUp: "รับเสื้อ",
};

const CREATE_ERROR: Record<NonNullable<CreateAdminFormState["error"]>, string> = {
  nameRequired: "กรุณากรอกชื่อ-นามสกุล",
  nameTooLong: "ชื่อยาวเกินไป (ไม่เกิน 100 ตัวอักษร)",
  invalidEmail: "รูปแบบอีเมลไม่ถูกต้อง",
  passwordLength: "รหัสผ่านต้องมีอย่างน้อย 8 ตัวอักษร",
  invalidScope: "กรุณาเลือกประเภทสิทธิ์แอดมิน",
  emailTaken: "อีเมลนี้มีบัญชีอยู่แล้ว",
  failed: "สร้างบัญชีไม่สำเร็จ กรุณาลองใหม่อีกครั้ง",
};

const REMOVE_ERROR: Record<string, string> = {
  notFound: "ไม่พบบัญชีนี้แล้ว",
  notAdmin: "บัญชีนี้ไม่ได้เป็นแอดมินแล้ว",
  self: "ถอนสิทธิ์ตัวเองไม่ได้",
  superAdmin: "ถอนสิทธิ์ Super Admin จากหน้าเว็บไม่ได้",
  failed: "ถอนสิทธิ์ไม่สำเร็จ กรุณาลองใหม่อีกครั้ง",
};

const EDIT_ERROR: Record<string, string> = {
  notFound: "ไม่พบคำสั่งซื้อนี้แล้ว",
  invalidSize: "ไซซ์ไม่ถูกต้อง",
  invalidQuantity: `จำนวนต้องอยู่ระหว่าง ${MIN_QUANTITY}–${MAX_QUANTITY} ตัว`,
  invalidStatus: "สถานะไม่ถูกต้อง",
  reasonRequired: "สถานะ “ข้อมูลไม่ถูกต้อง” ต้องระบุเหตุผลให้นักศึกษา",
  reasonTooLong: "เหตุผลยาวเกินไป (ไม่เกิน 500 ตัวอักษร)",
  pickupNeedsVerified: "บันทึก “รับเสื้อแล้ว” ได้เฉพาะสถานะ “ตรวจสอบเสร็จสิ้น”",
  noteRequired: "กรุณาระบุเหตุผลที่แก้ไข",
  noteTooLong: "เหตุผลที่แก้ไขยาวเกินไป (ไม่เกิน 500 ตัวอักษร)",
  failed: "บันทึกไม่สำเร็จ กรุณาลองใหม่อีกครั้ง",
};

const dateTime = new Intl.DateTimeFormat("th-TH", {
  timeZone: "Asia/Bangkok",
  day: "numeric",
  month: "short",
  year: "2-digit",
  hour: "2-digit",
  minute: "2-digit",
  hour12: false,
});
const formatDate = (iso: string | null) => (iso ? dateTime.format(new Date(iso)) : "—");

function formatChangeValue(field: string, value: string | number | boolean | null): string {
  if (value === null || value === "") return "—";
  if (field === "status") return STATUS_LABEL[value as OrderStatus] ?? String(value);
  if (field === "pickedUp") return value ? "รับแล้ว" : "ยังไม่รับ";
  if (field === "totalAmount") return `${Number(value).toLocaleString("th-TH")} บาท`;
  return String(value);
}

/** คำอธิบายของประวัติ 1 แถว เป็นภาษาคน */
function describeLog(log: AdminLogRow): string {
  const d = log.details;
  switch (log.action) {
    case "order_status_changed":
      return `${d.from ? STATUS_LABEL[d.from] : "—"} → ${d.to ? STATUS_LABEL[d.to] : "—"}`;
    case "order_picked_up":
      return d.pickedUp ? "บันทึกว่านักศึกษารับเสื้อแล้ว" : "ยกเลิกการบันทึกรับเสื้อ";
    case "order_shipped":
      return d.shipped
        ? `จัดส่งพัสดุแล้ว (เลขพัสดุ ${d.trackingNumber ?? "—"})`
        : "ยกเลิกสถานะจัดส่งพัสดุ";
    case "admin_created":
      return `สร้างบัญชี ${d.targetName ?? ""} (${d.targetEmail ?? "—"})${d.adminScope ? ` · ${SCOPE_SHORT_LABEL[d.adminScope]}` : ""}`;
    case "admin_removed":
      return `ถอนสิทธิ์ ${d.targetName ?? ""} (${d.targetEmail ?? "—"})`;
    case "admin_role_changed":
      return `เปลี่ยนสิทธิ์ ${d.targetName ?? ""} (${d.targetEmail ?? "—"}): ${d.fromScope ? SCOPE_SHORT_LABEL[d.fromScope] : "—"} → ${d.toScope ? SCOPE_SHORT_LABEL[d.toScope] : "—"}`;
    case "order_edited":
      return Object.entries(d.changes ?? {})
        .map(([field, c]) => `${FIELD_LABEL[field] ?? field}: ${formatChangeValue(field, c.from)} → ${formatChangeValue(field, c.to)}`)
        .join(" · ");
    case "order_window_changed":
      return `เปิด ${d.opensAt ? formatDate(d.opensAt) : "ทันที"} · ปิด ${d.closesAt ? formatDate(d.closesAt) : "ไม่กำหนด"}`;
  }
}

/** สุ่มรหัสผ่านเริ่มต้น 12 ตัว (ตัดตัวที่สับสนง่าย เช่น 0/O, 1/l ออก) */
function generatePassword(): string {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghjkmnpqrstuvwxyz23456789";
  const bytes = new Uint32Array(12);
  crypto.getRandomValues(bytes);
  return Array.from(bytes, (n) => chars[n % chars.length]).join("");
}

// ---------- ชิ้นส่วนเล็ก ----------

const inputClass =
  "h-12 w-full rounded-[10px] border border-line bg-white px-3.5 text-[15px] text-ink transition-colors hover:border-line-strong placeholder:text-ink-faint";
const labelClass = "text-[14px] font-semibold text-ink";
const cardClass = "rounded-[20px] border border-line bg-white shadow-card";

function SearchIcon() {
  return (
    <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" className="size-[18px]" aria-hidden="true">
      <circle cx="9" cy="9" r="5.5" />
      <path d="m13.5 13.5 3 3" />
    </svg>
  );
}

function EmptyRow({ children }: { children: React.ReactNode }) {
  return <p className="px-6 py-14 text-center text-[15px] text-ink-faint">{children}</p>;
}

// ---------- แท็บ 1: บัญชีแอดมิน ----------

function AdminsTab({ admins, currentAdminId }: { admins: AdminAccountRow[]; currentAdminId: string }) {
  const [state, formAction, isPending] = useActionState<CreateAdminFormState, FormData>(createAdmin, {});
  const formRef = useRef<HTMLFormElement>(null);
  const passwordRef = useRef<HTMLInputElement>(null);
  const [showPassword, setShowPassword] = useState(false);
  const [confirmId, setConfirmId] = useState<string | null>(null);
  const [removeError, setRemoveError] = useState<string | null>(null);
  const [isRemoving, startRemoving] = useTransition();
  const [changingScopeId, setChangingScopeId] = useState<string | null>(null);
  const [, startChangingScope] = useTransition();

  // สร้างสำเร็จ → ล้างฟอร์ม (state เปลี่ยนเป็นออบเจกต์ใหม่ทุกครั้งที่ส่งฟอร์ม)
  useEffect(() => {
    if (state.ok) formRef.current?.reset();
  }, [state]);

  function fillGeneratedPassword() {
    if (!passwordRef.current) return;
    passwordRef.current.value = generatePassword();
    setShowPassword(true); // แสดงให้เห็น จะได้จดไปให้แอดมินใหม่
  }

  function confirmRemove(userId: string) {
    setRemoveError(null);
    startRemoving(async () => {
      const result = await removeAdmin(userId);
      if (!result.ok) setRemoveError(REMOVE_ERROR[result.error] ?? REMOVE_ERROR.failed);
      setConfirmId(null);
    });
  }

  function handleScopeChange(userId: string, nextScope: AdminScope) {
    setRemoveError(null);
    setChangingScopeId(userId);
    startChangingScope(async () => {
      const result = await changeAdminScope(userId, nextScope);
      setChangingScopeId(null);
      if (!result.ok) {
        setRemoveError(REMOVE_ERROR[result.error] ?? "เปลี่ยนสิทธิ์ไม่สำเร็จ กรุณาลองใหม่อีกครั้ง");
      }
    });
  }

  return (
    <div className="grid grid-cols-1 xl:grid-cols-[400px_minmax(0,1fr)] gap-6 items-start">
      {/* ฟอร์มสร้างบัญชี */}
      <section className={`${cardClass} p-6 sm:p-7`} aria-labelledby="create-admin-title">
        <h2 id="create-admin-title" className="font-heading text-[19px] font-bold text-ink">สร้างบัญชีแอดมิน</h2>
        <p className="mt-1 text-[14px] leading-[1.6] text-ink-soft">
          แอดมินใหม่ใช้อีเมลและรหัสผ่านนี้เข้าสู่ระบบได้ทันที
        </p>

        <form ref={formRef} action={formAction} className="mt-6 flex flex-col gap-4">
          <label className="flex flex-col gap-1.5">
            <span className={labelClass}>ชื่อ-นามสกุล</span>
            <input name="fullName" type="text" required maxLength={100} defaultValue={state.values?.fullName} className={inputClass} placeholder="เช่น สมหญิง ใจดี" />
          </label>
          <label className="flex flex-col gap-1.5">
            <span className={labelClass}>อีเมล</span>
            <input name="email" type="email" required defaultValue={state.values?.email} className={inputClass} placeholder="name@sut.ac.th" />
          </label>
          <label className="flex flex-col gap-1.5">
            <span className={labelClass}>ประเภทสิทธิ์แอดมิน</span>
            <select
              name="adminScope"
              defaultValue={state.values?.adminScope ?? "finance"}
              className={`${inputClass} cursor-pointer`}
            >
              <option value="finance">{SCOPE_LABEL.finance}</option>
              <option value="pickup">{SCOPE_LABEL.pickup}</option>
            </select>
          </label>
          <div className="flex flex-col gap-1.5">
            <div className="flex items-baseline justify-between">
              <label htmlFor="new-admin-password" className={labelClass}>รหัสผ่านเริ่มต้น</label>
              <button type="button" onClick={fillGeneratedPassword} className="text-[13px] font-semibold text-burgundy underline-offset-4 hover:underline cursor-pointer">
                สุ่มรหัสผ่าน
              </button>
            </div>
            <div className="relative">
              <input
                id="new-admin-password"
                ref={passwordRef}
                name="password"
                type={showPassword ? "text" : "password"}
                required
                minLength={8}
                autoComplete="new-password"
                className={`${inputClass} pr-12 font-mono tracking-wide`}
                placeholder="อย่างน้อย 8 ตัวอักษร"
              />
              <button
                type="button"
                onClick={() => setShowPassword((v) => !v)}
                aria-label={showPassword ? "ซ่อนรหัสผ่าน" : "แสดงรหัสผ่าน"}
                aria-pressed={showPassword}
                className="absolute inset-y-0 right-0 flex w-12 items-center justify-center text-ink-faint hover:text-ink-soft cursor-pointer"
              >
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" className="size-5" aria-hidden="true">
                  <path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7-10-7-10-7Z" />
                  <circle cx="12" cy="12" r="3" />
                  {showPassword && <path d="m3 3 18 18" />}
                </svg>
              </button>
            </div>
            <p className="text-[13px] leading-[1.5] text-ink-faint">ส่งรหัสนี้ให้แอดมินใหม่ทางช่องทางที่ปลอดภัย</p>
          </div>

          {state.error && (
            <p role="alert" className="rounded-[10px] border border-[#F5C2C0] bg-[#FCE8E6] px-3.5 py-2.5 text-[14px] font-medium text-[#B42318]">
              {CREATE_ERROR[state.error]}
            </p>
          )}
          {state.ok && (
            <p role="status" className="rounded-[10px] border border-[#BFE3CC] bg-[#E4F3EA] px-3.5 py-2.5 text-[14px] font-medium text-[#1B7A43]">
              สร้างบัญชีแอดมินเรียบร้อยแล้ว
            </p>
          )}

          <Button type="submit" fullWidth label="สร้างบัญชี" isLoading={isPending} disabled={isPending} />
        </form>
      </section>

      {/* รายชื่อแอดมิน */}
      <section className={`${cardClass} overflow-hidden`} aria-labelledby="admin-list-title">
        <div className="flex items-baseline justify-between gap-3 px-6 pt-6 pb-4">
          <h2 id="admin-list-title" className="font-heading text-[19px] font-bold text-ink">แอดมินทั้งหมด</h2>
          <span className="text-[14px] text-ink-faint">{admins.length} บัญชี</span>
        </div>
        {removeError && (
          <p role="alert" className="mx-6 mb-4 rounded-[10px] border border-[#F5C2C0] bg-[#FCE8E6] px-3.5 py-2.5 text-[14px] font-medium text-[#B42318]">
            {removeError}
          </p>
        )}
        <ul className="divide-y divide-line border-t border-line">
          {admins.map((a) => {
            const isSelf = a.id === currentAdminId;
            const isConfirming = confirmId === a.id;
            return (
              <li key={a.id} className="flex flex-col sm:flex-row sm:items-center gap-3 sm:gap-5 px-6 py-4">
                <div className="flex min-w-0 flex-1 items-center gap-3">
                  <span className={`flex size-10 shrink-0 items-center justify-center rounded-full font-heading font-bold ${a.isSuperAdmin ? "bg-burgundy text-white" : "bg-burgundy-tint text-burgundy"}`}>
                    {a.fullName.charAt(0)}
                  </span>
                  <div className="min-w-0">
                    <p className="flex flex-wrap items-center gap-2 font-semibold text-ink">
                      <span className="truncate">{a.fullName}</span>
                      {a.isSuperAdmin ? (
                        <span className="rounded-full bg-gold-soft px-2 py-0.5 font-heading text-[11px] font-semibold text-gold-deep ring-1 ring-gold/60">
                          Super Admin
                        </span>
                      ) : a.adminScope === "pickup" ? (
                        <span className="rounded-full bg-[#EAF1FB] px-2 py-0.5 font-heading text-[11px] font-semibold text-[#1F4E99] ring-1 ring-[#CBDCF3]">
                          Pickup Admin
                        </span>
                      ) : (
                        <span className="rounded-full bg-burgundy-tint px-2 py-0.5 font-heading text-[11px] font-semibold text-burgundy">
                          Finance Admin
                        </span>
                      )}
                      {isSelf && <span className="text-[13px] font-medium text-ink-faint">(คุณ)</span>}
                    </p>
                    <p className="truncate text-[13px] text-ink-faint">{a.email}</p>
                  </div>
                </div>

                <div className="flex shrink-0 items-center gap-6 text-[13px] text-ink-soft sm:text-right">
                  <div>
                    <p className="font-heading text-[18px] font-bold leading-none text-ink">{a.logCount}</p>
                    <p className="mt-1 text-ink-faint">รายการ</p>
                  </div>
                  <div className="min-w-[110px]">
                    <p className="text-ink">{formatDate(a.lastActiveIso)}</p>
                    <p className="mt-0.5 text-ink-faint">ทำรายการล่าสุด</p>
                  </div>
                </div>

                <div className="flex flex-wrap shrink-0 items-center gap-2 sm:w-[270px] sm:justify-end">
                  {a.isSuperAdmin || isSelf ? (
                    <span className="text-[13px] text-ink-faint">—</span>
                  ) : isConfirming ? (
                    <>
                      <button
                        type="button"
                        onClick={() => confirmRemove(a.id)}
                        disabled={isRemoving}
                        className="h-9 rounded-[8px] bg-[#B42318] px-3 font-heading text-[13px] font-semibold text-white hover:bg-[#912018] disabled:opacity-60 cursor-pointer"
                      >
                        {isRemoving ? "กำลังถอน…" : "ยืนยันถอนสิทธิ์"}
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmId(null)}
                        disabled={isRemoving}
                        className="h-9 rounded-[8px] px-3 font-heading text-[13px] font-semibold text-ink-soft hover:bg-surface-sunken cursor-pointer"
                      >
                        ยกเลิก
                      </button>
                    </>
                  ) : (
                    <>
                      <select
                        aria-label={`เปลี่ยนสิทธิ์ของ ${a.fullName}`}
                        value={a.adminScope === "pickup" ? "pickup" : "finance"}
                        disabled={changingScopeId === a.id || isRemoving}
                        onChange={(e) => handleScopeChange(a.id, e.target.value as AdminScope)}
                        className="h-9 rounded-[8px] border border-line bg-white px-2.5 text-[13px] font-medium text-ink hover:border-line-strong disabled:opacity-60 cursor-pointer"
                      >
                        <option value="finance">Finance Admin</option>
                        <option value="pickup">Pickup Admin</option>
                      </select>
                      <button
                        type="button"
                        onClick={() => setConfirmId(a.id)}
                        disabled={changingScopeId === a.id}
                        className="h-9 rounded-[8px] border border-line px-3 font-heading text-[13px] font-semibold text-[#B42318] hover:border-[#F5C2C0] hover:bg-[#FCE8E6] disabled:opacity-60 cursor-pointer"
                      >
                        ถอนสิทธิ์
                      </button>
                    </>
                  )}
                </div>
              </li>
            );
          })}
        </ul>
      </section>
    </div>
  );
}

// ---------- แท็บ 2: ประวัติการทำงาน ----------

function LogsTab({ logs, admins }: { logs: AdminLogRow[]; admins: AdminAccountRow[] }) {
  const [adminFilter, setAdminFilter] = useState("all");
  const [actionFilter, setActionFilter] = useState<AdminAction | "all">("all");
  const [query, setQuery] = useState("");

  // แอดมินที่เคยมีประวัติ (รวมคนที่ถูกถอนสิทธิ์ไปแล้ว ซึ่งไม่อยู่ในรายชื่อแอดมินปัจจุบัน)
  const adminOptions = useMemo(() => {
    const map = new Map<string, string>();
    for (const a of admins) map.set(a.id, a.fullName);
    for (const l of logs) if (!map.has(l.adminId)) map.set(l.adminId, l.adminName);
    return [...map.entries()];
  }, [admins, logs]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return logs.filter(
      (l) =>
        (adminFilter === "all" || l.adminId === adminFilter) &&
        (actionFilter === "all" || l.action === actionFilter) &&
        (!q || (l.orderNumber ?? "").toLowerCase().includes(q) || describeLog(l).toLowerCase().includes(q) || (l.details.note ?? "").toLowerCase().includes(q))
    );
  }, [logs, adminFilter, actionFilter, query]);

  return (
    <section className={`${cardClass} overflow-hidden`} aria-label="ประวัติการทำงานของแอดมิน">
      {/* ตัวกรอง */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-[1fr_1fr_1.4fr] gap-3 border-b border-line p-4 sm:p-5">
        <label className="flex flex-col gap-1.5">
          <span className="text-[13px] font-semibold text-ink-soft">แอดมิน</span>
          <select value={adminFilter} onChange={(e) => setAdminFilter(e.target.value)} className={`${inputClass} h-11 cursor-pointer`}>
            <option value="all">ทุกคน</option>
            {adminOptions.map(([id, name]) => (
              <option key={id} value={id}>{name}</option>
            ))}
          </select>
        </label>
        <label className="flex flex-col gap-1.5">
          <span className="text-[13px] font-semibold text-ink-soft">ประเภท</span>
          <select value={actionFilter} onChange={(e) => setActionFilter(e.target.value as AdminAction | "all")} className={`${inputClass} h-11 cursor-pointer`}>
            <option value="all">ทุกประเภท</option>
            {(Object.keys(ACTION_LABEL) as AdminAction[]).map((a) => (
              <option key={a} value={a}>{ACTION_LABEL[a]}</option>
            ))}
          </select>
        </label>
        <label className="flex flex-col gap-1.5 sm:col-span-2 lg:col-span-1">
          <span className="text-[13px] font-semibold text-ink-soft">ค้นหา</span>
          <span className="relative">
            <span className="pointer-events-none absolute inset-y-0 left-3.5 flex items-center text-ink-faint"><SearchIcon /></span>
            <input value={query} onChange={(e) => setQuery(e.target.value)} type="search" placeholder="เลขคำสั่งซื้อ ชื่อ หรือหมายเหตุ" className={`${inputClass} h-11 pl-10`} />
          </span>
        </label>
      </div>

      <p className="px-5 sm:px-6 pt-4 text-[13px] text-ink-faint">แสดง {filtered.length} จาก {logs.length} รายการล่าสุด</p>

      {filtered.length === 0 ? (
        <EmptyRow>ไม่พบประวัติที่ตรงกับตัวกรอง</EmptyRow>
      ) : (
        <ol className="mt-2 divide-y divide-line">
          {filtered.map((log) => (
            <li key={log.id} className="grid grid-cols-1 md:grid-cols-[150px_180px_minmax(0,1fr)] gap-x-5 gap-y-1.5 px-5 sm:px-6 py-4">
              <time dateTime={log.createdAtIso} className="text-[13px] tabular-nums text-ink-faint md:pt-0.5">
                {formatDate(log.createdAtIso)}
              </time>
              <p className="truncate text-[14px] font-semibold text-ink">{log.adminName}</p>
              <div className="min-w-0">
                <p className="flex flex-wrap items-center gap-2 text-[14px] text-ink">
                  <span className={`rounded-full px-2.5 py-0.5 font-heading text-[12px] font-semibold ${ACTION_TONE[log.action]}`}>
                    {ACTION_LABEL[log.action]}
                  </span>
                  {log.orderNumber && <span className="font-heading font-semibold text-burgundy">{log.orderNumber}</span>}
                </p>
                <p className="mt-1 text-[14px] leading-[1.6] text-ink-soft break-words">{describeLog(log)}</p>
                {log.details.note && (
                  <p className="mt-1.5 rounded-[8px] bg-page px-3 py-2 text-[13px] leading-[1.6] text-ink-soft break-words">
                    <span className="font-semibold text-ink">หมายเหตุ: </span>
                    {log.details.note}
                  </p>
                )}
              </div>
            </li>
          ))}
        </ol>
      )}
    </section>
  );
}

// ---------- แท็บ 3: แก้ไขคำสั่งซื้อ ----------

function EditOrderDialog({ order, onClose }: { order: EditableOrderRow; onClose: () => void }) {
  const [size, setSize] = useState<Size>(order.size);
  const [quantity, setQuantity] = useState(order.quantity);
  const [status, setStatus] = useState<OrderStatus>(order.status);
  const [reason, setReason] = useState(order.rejectionReason ?? "");
  const [pickedUp, setPickedUp] = useState(order.pickedUp);
  const [note, setNote] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [isSaving, startSaving] = useTransition();

  // กด Esc เพื่อปิด
  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") onClose();
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  // ล็อกหน้าข้างหลังไม่ให้เลื่อนตามตอนเปิดกล่องแก้ไข (สำคัญบนมือถือ)
  useEffect(() => {
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = previous;
    };
  }, []);

  const total = order.unitPrice * quantity;
  const changeStatus = (next: OrderStatus) => {
    setStatus(next);
    if (next !== "verified") setPickedUp(false); // รับเสื้อได้เฉพาะสถานะตรวจสอบเสร็จสิ้น
  };

  function save() {
    setError(null);
    startSaving(async () => {
      const result = await updateOrderAsSuperAdmin({
        orderId: order.id,
        size,
        quantity,
        status,
        rejectionReason: status === "rejected" ? reason : null,
        pickedUp,
        note,
      });
      if (result.ok) onClose();
      else setError(EDIT_ERROR[result.error] ?? EDIT_ERROR.failed);
    });
  }

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-ink/50 p-0 sm:p-4" onClick={onClose}>
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="edit-order-title"
        onClick={(e) => e.stopPropagation()}
        className="flex max-h-[92vh] w-full max-w-[560px] flex-col overflow-hidden rounded-t-[20px] sm:rounded-[20px] bg-white shadow-xl"
      >
        <div className="flex items-start justify-between gap-4 border-b border-line px-6 py-5">
          <div>
            <h2 id="edit-order-title" className="font-heading text-[22px] font-bold text-burgundy">{order.orderNumber}</h2>
            <p className="mt-0.5 text-[14px] text-ink-soft">
              {order.studentName}
              <span className="text-ink-faint"> · {order.studentId ?? "บุคคลภายนอก"}</span>
            </p>
          </div>
          <button type="button" onClick={onClose} aria-label="ปิด" className="flex size-9 shrink-0 items-center justify-center rounded-full text-ink-soft hover:bg-surface-sunken hover:text-ink cursor-pointer">
            <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" className="size-4" aria-hidden="true"><path d="M4 4l8 8M12 4l-8 8" /></svg>
          </button>
        </div>

        <div className="flex min-w-0 flex-col gap-6 overflow-y-auto overflow-x-hidden overscroll-contain px-5 sm:px-6 py-6">
          {/* ไซซ์ */}
          <fieldset>
            <legend className={labelClass}>ไซซ์</legend>
            <div className="mt-2 grid grid-cols-5 gap-2">
              {SIZES.map((s) => (
                <button
                  key={s}
                  type="button"
                  onClick={() => setSize(s)}
                  aria-pressed={s === size}
                  className={`h-10 rounded-[8px] border font-heading text-[14px] font-semibold transition-colors cursor-pointer ${s === size ? "border-burgundy bg-burgundy text-white" : "border-line bg-white text-ink hover:border-burgundy hover:text-burgundy"}`}
                >
                  {s}
                </button>
              ))}
            </div>
          </fieldset>

          {/* จำนวน + ยอดรวม */}
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div className="shrink-0">
              <span className={`${labelClass} block`}>จำนวน</span>
              <div className="mt-2 inline-flex items-center rounded-[10px] border border-line bg-white p-1">
                <button type="button" onClick={() => setQuantity((q) => Math.max(MIN_QUANTITY, q - 1))} disabled={quantity <= MIN_QUANTITY} aria-label="ลดจำนวน" className="size-9 rounded-[8px] text-ink hover:bg-surface-sunken disabled:opacity-30 cursor-pointer disabled:cursor-not-allowed">
                  <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" className="mx-auto size-4" aria-hidden="true"><path d="M3 8h10" /></svg>
                </button>
                <span className="w-10 text-center font-heading text-[18px] font-bold text-ink" aria-live="polite">{quantity}</span>
                <button type="button" onClick={() => setQuantity((q) => Math.min(MAX_QUANTITY, q + 1))} disabled={quantity >= MAX_QUANTITY} aria-label="เพิ่มจำนวน" className="size-9 rounded-[8px] text-ink hover:bg-surface-sunken disabled:opacity-30 cursor-pointer disabled:cursor-not-allowed">
                  <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" className="mx-auto size-4" aria-hidden="true"><path d="M8 3v10M3 8h10" /></svg>
                </button>
              </div>
            </div>
            <div className="min-w-0 text-right">
              <p className="text-[13px] text-ink-faint">ยอดรวม ({order.unitPrice} บาท/ตัว)</p>
              <p className="font-heading text-[26px] font-bold leading-tight text-burgundy">{total.toLocaleString("th-TH")} บาท</p>
              {total !== order.totalAmount && (
                <p className="text-[12px] text-[#9A5B00]">เดิม {order.totalAmount.toLocaleString("th-TH")} บาท — ตรวจยอดโอนของนักศึกษาด้วย</p>
              )}
            </div>
          </div>

          {/* สถานะ */}
          <fieldset>
            <legend className={labelClass}>สถานะ</legend>
            <div className="mt-2 grid grid-cols-2 gap-2">
              {(Object.keys(STATUS_LABEL) as OrderStatus[]).map((s) => (
                <label
                  key={s}
                  className={`flex h-11 items-center gap-2 rounded-[10px] border px-3 text-[14px] font-medium cursor-pointer transition-colors ${s === status ? "border-burgundy bg-burgundy-tint text-burgundy" : "border-line text-ink hover:border-line-strong"}`}
                >
                  <input type="radio" name="status" value={s} checked={s === status} onChange={() => changeStatus(s)} className="accent-burgundy" />
                  {STATUS_LABEL[s]}
                </label>
              ))}
            </div>
          </fieldset>

          {status === "rejected" && (
            <label className="flex flex-col gap-1.5">
              <span className={labelClass}>เหตุผลที่ข้อมูลไม่ถูกต้อง <span className="font-normal text-ink-faint">(นักศึกษาจะเห็นข้อความนี้)</span></span>
              <textarea value={reason} onChange={(e) => setReason(e.target.value)} rows={2} maxLength={500} className={`${inputClass} h-auto py-3 leading-[1.6]`} />
            </label>
          )}

          <label className={`flex items-center gap-3 rounded-[10px] border border-line px-4 py-3 ${status === "verified" ? "cursor-pointer" : "opacity-50"}`}>
            <input type="checkbox" checked={pickedUp} disabled={status !== "verified"} onChange={(e) => setPickedUp(e.target.checked)} className="size-4 accent-burgundy" />
            <span className="text-[14px] text-ink">
              นักศึกษารับเสื้อแล้ว
              {status !== "verified" && <span className="block text-[12px] text-ink-faint">ใช้ได้เฉพาะสถานะ “ตรวจสอบเสร็จสิ้น”</span>}
            </span>
          </label>

          <label className="flex flex-col gap-1.5">
            <span className={labelClass}>เหตุผลที่แก้ไข <span className="text-[#B42318]">*</span></span>
            <textarea
              value={note}
              onChange={(e) => setNote(e.target.value)}
              rows={2}
              maxLength={500}
              placeholder="เช่น นักศึกษาแจ้งเปลี่ยนไซซ์ทางอีเมล 18 พ.ย."
              className={`${inputClass} h-auto py-3 leading-[1.6]`}
            />
            <span className="text-[12px] text-ink-faint">บันทึกลงประวัติการทำงาน พร้อมค่าเดิมและค่าใหม่</span>
          </label>

          {error && (
            <p role="alert" className="rounded-[10px] border border-[#F5C2C0] bg-[#FCE8E6] px-3.5 py-2.5 text-[14px] font-medium text-[#B42318]">{error}</p>
          )}
        </div>

        <div className="flex justify-end gap-3 border-t border-line bg-page px-6 py-4">
          <Button variant="Ghost" label="ยกเลิก" onClick={onClose} disabled={isSaving} />
          <Button label="บันทึกการแก้ไข" onClick={save} isLoading={isSaving} disabled={isSaving || !note.trim()} />
        </div>
      </div>
    </div>
  );
}

function OrdersTab({ orders }: { orders: EditableOrderRow[] }) {
  const [query, setQuery] = useState("");
  const [editingId, setEditingId] = useState<string | null>(null);
  const editing = orders.find((o) => o.id === editingId) ?? null;

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return orders;
    return orders.filter(
      (o) =>
        o.orderNumber.toLowerCase().includes(q) ||
        o.studentName.toLowerCase().includes(q) ||
        (o.studentId ?? "บุคคลภายนอก").toLowerCase().includes(q)
    );
  }, [orders, query]);

  return (
    <section className={`${cardClass} overflow-hidden`} aria-label="แก้ไขคำสั่งซื้อ">
      <div className="flex flex-col sm:flex-row sm:items-center gap-3 border-b border-line p-4 sm:p-5">
        <span className="relative flex-1">
          <span className="pointer-events-none absolute inset-y-0 left-3.5 flex items-center text-ink-faint"><SearchIcon /></span>
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            type="search"
            aria-label="ค้นหาคำสั่งซื้อ"
            placeholder="ค้นหาเลขคำสั่งซื้อ ชื่อ หรือรหัสนักศึกษา"
            className={`${inputClass} h-11 pl-10`}
          />
        </span>
        <span className="text-[13px] text-ink-faint sm:w-[110px] sm:text-right">{filtered.length} คำสั่งซื้อ</span>
      </div>

      {filtered.length === 0 ? (
        <EmptyRow>ไม่พบคำสั่งซื้อ</EmptyRow>
      ) : (
        <>
        {/* มือถือ/แท็บเล็ตเล็ก: แสดงเป็นการ์ดทีละคำสั่งซื้อ ไม่ต้องเลื่อนตารางไปข้าง ๆ */}
        <ul className="divide-y divide-line md:hidden">
          {filtered.map((o) => (
            <li key={o.id} className="flex items-center gap-3 px-4 py-4">
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                  <span className="font-heading text-[15px] font-semibold text-ink">{o.orderNumber}</span>
                  <Status status={o.status} label={STATUS_LABEL[o.status]} />
                  {o.pickedUp && <span className="text-[12px] font-semibold text-[#1B7A43]">รับแล้ว</span>}
                </div>
                <p className="mt-1 truncate text-[14px] text-ink">
                  {o.studentName}
                  <span className="text-ink-faint"> · {o.studentId ?? "บุคคลภายนอก"}</span>
                </p>
                <p className="mt-0.5 font-heading text-[13px] text-ink-soft">
                  {o.size} × {o.quantity} · {o.totalAmount.toLocaleString("th-TH")} บาท
                </p>
              </div>
              <button
                type="button"
                onClick={() => setEditingId(o.id)}
                className="h-10 shrink-0 rounded-[8px] border-[1.5px] border-burgundy px-4 font-heading text-[14px] font-semibold text-burgundy hover:bg-burgundy-tint cursor-pointer"
              >
                แก้ไข
              </button>
            </li>
          ))}
        </ul>

        {/* จอใหญ่: ตาราง */}
        <div className="hidden md:block overflow-x-auto">
          <table className="w-full min-w-[720px] text-[14px]">
            <thead className="bg-surface-sunken text-left text-[13px] text-ink-soft">
              <tr>
                <th scope="col" className="px-5 py-3 font-semibold">คำสั่งซื้อ</th>
                <th scope="col" className="px-4 py-3 font-semibold">ผู้สั่งซื้อ</th>
                <th scope="col" className="px-4 py-3 font-semibold">ไซซ์ × จำนวน</th>
                <th scope="col" className="px-4 py-3 font-semibold text-right">ยอด</th>
                <th scope="col" className="px-4 py-3 font-semibold">สถานะ</th>
                <th scope="col" className="px-5 py-3"><span className="sr-only">แก้ไข</span></th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {filtered.map((o) => (
                <tr key={o.id} className="transition-colors hover:bg-page">
                  <td className="px-5 py-3.5 font-heading font-semibold text-ink">{o.orderNumber}</td>
                  <td className="px-4 py-3.5">
                    <p className="text-ink">{o.studentName}</p>
                    <p className="text-[12px] text-ink-faint">{o.studentId ?? "บุคคลภายนอก"}</p>
                  </td>
                  <td className="px-4 py-3.5 font-heading text-ink">{o.size} × {o.quantity}</td>
                  <td className="px-4 py-3.5 text-right font-heading text-ink">{o.totalAmount.toLocaleString("th-TH")}</td>
                  <td className="px-4 py-3.5">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <Status status={o.status} label={STATUS_LABEL[o.status]} />
                      {o.pickedUp && <span className="text-[12px] font-semibold text-[#1B7A43]">รับแล้ว</span>}
                    </div>
                  </td>
                  <td className="px-5 py-3.5 text-right">
                    <button
                      type="button"
                      onClick={() => setEditingId(o.id)}
                      className="h-9 rounded-[8px] border-[1.5px] border-burgundy px-3.5 font-heading text-[13px] font-semibold text-burgundy hover:bg-burgundy-tint cursor-pointer"
                    >
                      แก้ไข
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        </>
      )}

      {/* key = รีเซ็ตค่าในฟอร์มทุกครั้งที่เปิดคำสั่งซื้อใหม่ */}
      {editing && <EditOrderDialog key={editing.id} order={editing} onClose={() => setEditingId(null)} />}
    </section>
  );
}

// ---------- แท็บ 4: รอบการจอง ----------

const WINDOW_ERROR: Record<string, string> = {
  invalidDate: "รูปแบบวันเวลาไม่ถูกต้อง",
  closeBeforeOpen: "วันปิดรับจองต้องอยู่หลังวันเปิดรับจอง",
  failed: "บันทึกไม่สำเร็จ กรุณาลองใหม่อีกครั้ง",
};

const WINDOW_STATE: Record<OrderWindowState, { label: string; tone: string; hint: string }> = {
  open: { label: "เปิดรับจองอยู่", tone: "bg-[#E4F3EA] text-[#1B7A43]", hint: "นักศึกษาสั่งจองได้ตามปกติ" },
  upcoming: { label: "ยังไม่ถึงวันเปิด", tone: "bg-[#FFF2D9] text-[#9A5B00]", hint: "นักศึกษาเห็นวันเปิดรับจอง แต่ยังสั่งไม่ได้" },
  closed: { label: "ปิดรับจองแล้ว", tone: "bg-surface-sunken text-ink-soft", hint: "สร้างคำสั่งซื้อใหม่ไม่ได้ (ส่งสลิปแก้ไขของคำสั่งซื้อเดิมยังทำได้)" },
};

/**
 * ช่องวัน + เวลา (ใช้ DatePicker และ TimePicker ตัวเดียวกับหน้ากรอกสลิป)
 * value รูปแบบ "2026-11-20T08:30" หรือ "" = ไม่กำหนด
 */
function DateTimeField({
  title,
  name,
  value,
  onChange,
  defaultTime,
  emptyHint,
}: {
  title: string;
  name: string;
  value: string;
  onChange: (value: string) => void;
  /** เวลาที่ใส่ให้อัตโนมัติเมื่อเลือกวันแต่ยังไม่เลือกเวลา */
  defaultTime: string;
  emptyHint: string;
}) {
  const [date = "", time = ""] = value ? value.split("T") : [];
  // DatePicker/TimePicker เก็บค่าเอง → ถ้าค่าเปลี่ยนจากภายนอก (ล้างค่า / ปิดรับจองตอนนี้) ให้สร้างช่องใหม่เพื่อแสดงค่าล่าสุด
  // ค่าที่ผู้ใช้เลือกเองจะไม่ทำให้สร้างใหม่ (กล่องเลือกเวลาจะได้ไม่ปิดเองระหว่างเลือก)
  const [emitted, setEmitted] = useState(value);
  const [pickerKey, setPickerKey] = useState(0);
  if (value !== emitted) {
    setEmitted(value);
    setPickerKey((k) => k + 1);
  }
  function emit(next: string) {
    setEmitted(next);
    onChange(next);
  }

  return (
    <fieldset className="flex flex-col gap-2">
      <div className="flex items-center justify-between gap-3">
        <legend className={labelClass}>{title}</legend>
        {value && (
          <button
            type="button"
            onClick={() => onChange("")}
            className="text-[13px] font-semibold text-ink-soft underline-offset-4 hover:text-burgundy hover:underline cursor-pointer"
          >
            ล้างค่า
          </button>
        )}
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <DatePicker
          key={`d-${pickerKey}`}
          label="วันที่"
          name={`${name}Date`}
          defaultValue={date}
          // ยังไม่มีเวลา → ใส่เวลาเริ่มต้นให้ และสร้างช่องใหม่ให้ช่องเวลาแสดงค่านั้น
          onChange={(nextDate) => (time ? emit(`${nextDate}T${time}`) : onChange(`${nextDate}T${defaultTime}`))}
        />
        <TimePicker
          key={`t-${pickerKey}`}
          label="เวลา"
          name={`${name}Time`}
          defaultValue={time}
          onChange={(nextTime) => (date ? emit(`${date}T${nextTime}`) : onChange(`${todayBangkok()}T${nextTime}`))}
        />
      </div>
      {!value && <span className="text-[12px] text-ink-faint">{emptyHint}</span>}
    </fieldset>
  );
}

/** วันนี้ตามเวลาไทย รูปแบบ "2026-11-20" */
function todayBangkok() {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Bangkok" }).format(new Date());
}

function OrderWindowTab({ orderWindow }: { orderWindow: OrderWindow }) {
  const [opensAt, setOpensAt] = useState(toBangkokDateTimeLocal(orderWindow.opensAt));
  const [closesAt, setClosesAt] = useState(toBangkokDateTimeLocal(orderWindow.closesAt));
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(null);
  const [isSaving, startSaving] = useTransition();
  const state = getOrderWindowState(orderWindow);

  function save() {
    setMessage(null);
    startSaving(async () => {
      const result = await updateOrderWindow(opensAt, closesAt);
      setMessage(result.ok ? { ok: true, text: "บันทึกรอบการจองแล้ว" } : { ok: false, text: WINDOW_ERROR[result.error] });
    });
  }

  return (
    <section className={`${cardClass} max-w-[720px] p-6 sm:p-8`} aria-labelledby="window-title">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 id="window-title" className="font-heading text-[19px] font-bold text-ink">รอบการจอง</h2>
        <span className={`rounded-full px-3 py-1 font-heading text-[13px] font-semibold ${WINDOW_STATE[state].tone}`}>
          ตอนนี้: {WINDOW_STATE[state].label}
        </span>
      </div>
      <p className="mt-1 text-[14px] leading-[1.6] text-ink-soft">{WINDOW_STATE[state].hint}</p>

      <div className="mt-6 flex flex-col gap-6">
        <DateTimeField
          title="เปิดรับจอง"
          name="opensAt"
          value={opensAt}
          onChange={setOpensAt}
          defaultTime="00:00"
          emptyHint="เว้นว่าง = เปิดได้ทันที"
        />
        <DateTimeField
          title="ปิดรับจอง"
          name="closesAt"
          value={closesAt}
          onChange={setClosesAt}
          defaultTime="23:59"
          emptyHint="เว้นว่าง = ยังไม่กำหนดวันปิด"
        />
      </div>
      <p className="mt-3 text-[13px] text-ink-faint">เวลาทั้งหมดเป็นเวลาประเทศไทย · หน้าแรกจะแสดงวันปิดรับจองให้นักศึกษาเห็นอัตโนมัติ</p>

      {message && (
        <p
          role={message.ok ? "status" : "alert"}
          className={`mt-4 rounded-[10px] border px-3.5 py-2.5 text-[14px] font-medium ${message.ok ? "border-[#BFE3CC] bg-[#E4F3EA] text-[#1B7A43]" : "border-[#F5C2C0] bg-[#FCE8E6] text-[#B42318]"}`}
        >
          {message.text}
        </p>
      )}

      <div className="mt-6 flex flex-wrap gap-3">
        <Button label="บันทึกรอบการจอง" onClick={save} isLoading={isSaving} disabled={isSaving} />
        <Button
          variant="Ghost"
          label="ปิดรับจองตอนนี้"
          disabled={isSaving}
          onClick={() => setClosesAt(toBangkokDateTimeLocal(new Date().toISOString()))}
        />
      </div>
    </section>
  );
}

// ---------- หน้าหลัก ----------

const TABS: { id: Tab; label: string }[] = [
  { id: "admins", label: "บัญชีแอดมิน" },
  { id: "logs", label: "ประวัติการทำงาน" },
  { id: "orders", label: "แก้ไขคำสั่งซื้อ" },
  { id: "window", label: "รอบการจอง" },
];

export default function SuperAdminDashboard({
  data,
  admin,
}: {
  data: SuperAdminData;
  admin: { id: string; name: string; email: string };
}) {
  const [tab, setTab] = useState<Tab>("admins");
  const [menuOpen, setMenuOpen] = useState(false);
  const [, startTransition] = useTransition();

  const counts: Partial<Record<Tab, number>> = { admins: data.admins.length, logs: data.logs.length, orders: data.orders.length };

  const adminNav = (
    <AdminNav
      activeId="super"
      adminBadgeText="ระบบหลังบ้าน · Super Admin"
      adminBadgeTone="gold"
      navItems={getAdminNavItemsForRole("super_admin")}
      user={{ name: admin.name, email: admin.email, avatarInitial: admin.name.charAt(0), avatarBg: "#800020" }}
      logoutHref=""
      onLogout={() => startTransition(() => logout())}
    />
  );

  return (
    <div className="flex min-h-dvh bg-page">
      {/* แถบสีขาวติดจอด้านหลังเมนู: iPad เลื่อนจนสุดแล้วหน้าเด้ง จะไม่เห็นพื้นสีครีมโผล่ใต้เมนู */}
      <div aria-hidden="true" className="pointer-events-none fixed inset-y-0 left-0 z-0 hidden w-[225px] border-r border-line bg-white lg:block" />
      <div className="sticky top-0 hidden h-dvh shrink-0 z-20 lg:block">{adminNav}</div>

      {/* มือถือ/แท็บเล็ต: เมนูเลื่อนออกมาจากซ้าย */}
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
              <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" className="size-4" aria-hidden="true"><path d="M4 4l8 8M12 4l-8 8" /></svg>
            </button>
          </div>
        </div>
      )}

      <div className="flex-1 flex flex-col min-w-0">
        <div className="sticky top-0 z-30 flex h-16 items-center justify-between border-b border-line bg-white px-4 lg:hidden">
          <div className="flex min-w-0 items-center gap-3">
            <div className="relative h-9 w-[140px] shrink-0">
              <Image src="/ENGi Lettermark-TH-Burgundy.png" alt="สำนักวิชาวิศวกรรมศาสตร์ มทส." fill sizes="140px" className="object-contain object-left" priority />
            </div>
            <span className="truncate rounded-[6px] bg-gold-soft px-2 py-0.5 text-[12px] font-semibold text-gold-deep ring-1 ring-gold/60">Super Admin</span>
          </div>
          <button
            type="button"
            onClick={() => setMenuOpen(true)}
            aria-label="เปิดเมนู"
            aria-expanded={menuOpen}
            className="flex size-10 shrink-0 items-center justify-center rounded-[10px] border border-line text-ink hover:bg-page cursor-pointer"
          >
            <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" className="size-5" aria-hidden="true"><path d="M3 5h14M3 10h14M3 15h14" /></svg>
          </button>
        </div>

        <main className="flex-1 px-4 sm:px-8 lg:px-10 py-6 sm:py-8 max-w-7xl w-full">
          <div className="flex flex-col gap-1 pb-6 border-b border-line">
            <h1 className="font-heading font-bold text-[24px] sm:text-[30px] leading-[1.2] text-ink">Super Admin</h1>
            <p className="text-[15px] leading-[1.6] text-ink-soft">
              จัดการบัญชีแอดมิน ตรวจสอบประวัติการทำงาน และแก้ไขคำสั่งซื้อที่มีปัญหา — ทุกการกระทำในหน้านี้ถูกบันทึกลงประวัติ
            </p>
          </div>

          {/* แท็บ */}
          <div role="tablist" aria-label="ส่วนของ Super Admin" className="mt-6 flex gap-1 overflow-x-auto border-b border-line">
            {TABS.map((t) => {
              const active = t.id === tab;
              return (
                <button
                  key={t.id}
                  role="tab"
                  type="button"
                  aria-selected={active}
                  aria-controls={`panel-${t.id}`}
                  id={`tab-${t.id}`}
                  onClick={() => setTab(t.id)}
                  className={`relative -mb-px flex shrink-0 items-center gap-2 px-4 py-3 font-heading text-[15px] font-semibold whitespace-nowrap transition-colors cursor-pointer border-b-[3px] ${active ? "border-burgundy text-burgundy" : "border-transparent text-ink-soft hover:text-ink"}`}
                >
                  {t.label}
                  {counts[t.id] !== undefined && (
                    <span className={`rounded-full px-2 py-0.5 text-[12px] ${active ? "bg-burgundy text-white" : "bg-surface-sunken text-ink-soft"}`}>{counts[t.id]}</span>
                  )}
                </button>
              );
            })}
          </div>

          <div role="tabpanel" id={`panel-${tab}`} aria-labelledby={`tab-${tab}`} className="pt-6">
            {tab === "admins" && <AdminsTab admins={data.admins} currentAdminId={admin.id} />}
            {tab === "logs" && <LogsTab logs={data.logs} admins={data.admins} />}
            {tab === "orders" && <OrdersTab orders={data.orders} />}
            {tab === "window" && <OrderWindowTab orderWindow={data.orderWindow} />}
          </div>
        </main>
      </div>
    </div>
  );
}
