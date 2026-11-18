// ช่องเลือกวันที่แบบปฏิทิน ตกแต่งตามสไตล์เว็บ (แทนปฏิทินของเบราว์เซอร์ซึ่งตกแต่งไม่ได้และแสดงภาษาตามเครื่อง)
// ค่าที่ส่งไปกับฟอร์มเป็นรูปแบบ "2026-11-15" ผ่าน <input type="hidden" name={name}>
"use client";

import { useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { usePopover } from "./usePopover";

type DatePickerProps = {
  label: string;
  /** ชื่อช่อง ใช้ตอนส่งฟอร์ม */
  name: string;
  /** ค่าเริ่มต้นรูปแบบ "2026-11-15" */
  defaultValue?: string;
  /** เลือกวันหลังวันนี้ไม่ได้ (เช่น วันที่โอนเงิน) */
  disableFuture?: boolean;
  /** ข้อความข้อผิดพลาด (ขอบจะเป็นสีแดง) */
  error?: string;
  onChange?: (value: string) => void;
};

type Ymd = { year: number; month: number; day: number }; // month: 0 = มกราคม

/** วันนี้ตามเวลาประเทศไทย */
function todayInBangkok(): Ymd {
  const [year, month, day] = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Bangkok" })
    .format(new Date())
    .split("-")
    .map(Number);
  return { year, month: month - 1, day };
}

/** {2026, 10, 5} → "2026-11-05" */
function toValue({ year, month, day }: Ymd) {
  return `${year}-${String(month + 1).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
}

function fromValue(value: string): Ymd {
  const [year, month, day] = value.split("-").map(Number);
  return { year, month: month - 1, day };
}

/** ใช้ Date แบบ UTC เพื่อไม่ให้วันเลื่อนตามเขตเวลาของเครื่อง */
function utcDate({ year, month, day }: Ymd) {
  return new Date(Date.UTC(year, month, day));
}

function compare(a: Ymd, b: Ymd) {
  return utcDate(a).getTime() - utcDate(b).getTime();
}

export default function DatePicker({ label, name, defaultValue = "", disableFuture = false, error, onChange }: DatePickerProps) {
  const t = useTranslations("DatePicker");
  const locale = useLocale();
  // ปฏิทินสูงประมาณ 340px (ใช้ตัดสินใจว่าเปิดลงหรือเปิดขึ้น)
  const { wrapperRef, open, setOpen, toggle: togglePopover, placementClass } = usePopover(340);

  const initialValid = /^\d{4}-\d{2}-\d{2}$/.test(defaultValue) ? defaultValue : "";
  const [value, setValue] = useState(initialValid); // "" = ยังไม่เลือก
  // เดือนที่กำลังแสดงในปฏิทิน
  const [view, setView] = useState(() => {
    const initial = initialValid ? fromValue(initialValid) : todayInBangkok();
    return { year: initial.year, month: initial.month };
  });

  const today = todayInBangkok();
  const selected = value ? fromValue(value) : null;

  // ชื่อเดือน/วันตามภาษาของเว็บ (ภาษาไทยแสดงปี พ.ศ. ให้เอง)
  const monthTitle = new Intl.DateTimeFormat(locale, { timeZone: "UTC", month: "long", year: "numeric" }).format(
    utcDate({ ...view, day: 1 })
  );
  const fullDate = new Intl.DateTimeFormat(locale, { timeZone: "UTC", day: "numeric", month: "long", year: "numeric" });
  const shortDate = new Intl.DateTimeFormat(locale, { timeZone: "UTC", day: "numeric", month: "short", year: "numeric" });
  const weekdayName = new Intl.DateTimeFormat(locale, { timeZone: "UTC", weekday: "narrow" });
  // 4 ม.ค. 2569 (UTC) เป็นวันอาทิตย์ → ได้ชื่อวันแบบสั้นที่สุด อา จ อ พ พฤ ศ ส
  const weekdays = Array.from({ length: 7 }, (_, i) => weekdayName.format(new Date(Date.UTC(2026, 0, 4 + i))));

  // ช่องว่างก่อนวันที่ 1 + วันทั้งหมดของเดือน
  const firstWeekday = utcDate({ ...view, day: 1 }).getUTCDay();
  const daysInMonth = new Date(Date.UTC(view.year, view.month + 1, 0)).getUTCDate();
  const cells: (number | null)[] = [
    ...Array.from({ length: firstWeekday }, () => null),
    ...Array.from({ length: daysInMonth }, (_, i) => i + 1),
  ];

  const isFuture = (day: Ymd) => disableFuture && compare(day, today) > 0;
  const canGoNext = !disableFuture || view.year < today.year || (view.year === today.year && view.month < today.month);

  function moveMonth(step: number) {
    const date = new Date(Date.UTC(view.year, view.month + step, 1));
    setView({ year: date.getUTCFullYear(), month: date.getUTCMonth() });
  }

  function pick(day: Ymd) {
    const next = toValue(day);
    setValue(next);
    setOpen(false);
    onChange?.(next);
  }

  function toggle() {
    // เปิดปฏิทินที่เดือนของวันที่เลือกไว้ (ถ้ายังไม่เลือก ใช้เดือนนี้)
    if (!open) {
      const base = selected ?? today;
      setView({ year: base.year, month: base.month });
    }
    togglePopover();
  }

  return (
    <div ref={wrapperRef} className="relative flex flex-col gap-1.5">
      <span className="text-[14px] font-semibold text-ink">{label}</span>
      <input type="hidden" name={name} value={value} />

      {/* ช่องที่แสดงวันที่ที่เลือก กดเพื่อเปิดปฏิทิน */}
      <button
        type="button"
        onClick={toggle}
        aria-haspopup="dialog"
        aria-expanded={open}
        className={`flex h-12 items-center gap-2 rounded-[10px] border bg-white px-3.5 text-left transition-colors cursor-pointer ${
          error
            ? "border-[#B42318]"
            : open
              ? "border-burgundy ring-2 ring-burgundy/15"
              : "border-line hover:border-burgundy/40"
        }`}
      >
        {/* ไอคอนปฏิทิน */}
        <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" className="size-5 shrink-0 text-burgundy" aria-hidden="true">
          <rect x="3" y="4.5" width="14" height="12.5" rx="2" />
          <path d="M3 8.5h14M7 3v3M13 3v3" />
        </svg>
        <span className={`flex-1 truncate ${selected ? "font-medium" : "text-ink-faint"}`}>
          {selected ? shortDate.format(utcDate(selected)) : t("placeholder")}
        </span>
        <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" className={`size-4 shrink-0 text-ink-faint transition-transform ${open ? "rotate-180" : ""}`} aria-hidden="true">
          <path d="M4 6l4 4 4-4" />
        </svg>
      </button>

      {/* ปฏิทิน */}
      {open && (
        <div
          role="dialog"
          aria-label={label}
          className={`absolute left-0 ${placementClass} z-20 w-full min-w-[248px] max-w-[280px] rounded-2xl border border-line bg-white p-3 shadow-lg`}
        >
          {/* หัวปฏิทิน: เดือนก่อน / ชื่อเดือน / เดือนถัดไป */}
          <div className="flex items-center justify-between">
            <button
              type="button"
              onClick={() => moveMonth(-1)}
              aria-label={t("prevMonth")}
              className="flex size-8 items-center justify-center rounded-full text-burgundy hover:bg-burgundy-tint cursor-pointer"
            >
              <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="size-4" aria-hidden="true">
                <path d="M10 4L6 8l4 4" />
              </svg>
            </button>
            <p className="font-heading font-semibold" aria-live="polite">{monthTitle}</p>
            <button
              type="button"
              onClick={() => moveMonth(1)}
              disabled={!canGoNext}
              aria-label={t("nextMonth")}
              className="flex size-8 items-center justify-center rounded-full text-burgundy hover:bg-burgundy-tint cursor-pointer disabled:cursor-not-allowed disabled:text-line-strong disabled:hover:bg-transparent"
            >
              <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="size-4" aria-hidden="true">
                <path d="M6 4l4 4-4 4" />
              </svg>
            </button>
          </div>

          {/* ชื่อวัน อา.–ส. */}
          <div className="mt-2 grid grid-cols-7 text-center text-xs font-medium text-secondary">
            {weekdays.map((weekday) => (
              <span key={weekday} className="py-1">{weekday}</span>
            ))}
          </div>

          {/* วันที่ */}
          <div className="grid grid-cols-7 gap-y-0.5 text-center">
            {cells.map((day, index) => {
              if (day === null) return <span key={`empty-${index}`} />;
              const date = { ...view, day };
              const isSelected = selected !== null && compare(date, selected) === 0;
              const isToday = compare(date, today) === 0;
              const disabled = isFuture(date);
              return (
                <button
                  key={day}
                  type="button"
                  onClick={() => pick(date)}
                  disabled={disabled}
                  aria-label={fullDate.format(utcDate(date))}
                  aria-pressed={isSelected}
                  className={`mx-auto flex size-8 items-center justify-center rounded-full text-sm tabular-nums transition-colors ${
                    isSelected
                      ? "bg-burgundy font-semibold text-white"
                      : disabled
                        ? "cursor-not-allowed text-line-strong"
                        : `cursor-pointer hover:bg-burgundy-tint ${isToday ? "font-semibold text-burgundy ring-1 ring-burgundy" : ""}`
                  }`}
                >
                  {day}
                </button>
              );
            })}
          </div>

          {/* ปุ่มลัด: เลือกวันนี้ */}
          <div className="mt-2 flex justify-end border-t border-line pt-2">
            <button
              type="button"
              onClick={() => pick(today)}
              className="rounded-lg px-3 py-1 text-sm font-semibold text-burgundy hover:bg-burgundy-tint cursor-pointer"
            >
              {t("today")}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
