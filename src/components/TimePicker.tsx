// ช่องเลือกเวลาแบบ 24 ชั่วโมง ตกแต่งตามสไตล์เว็บ (คู่กับ DatePicker)
// กดแล้วเปิดกล่องที่มี 2 คอลัมน์: ชั่วโมง | นาที เลื่อนในกล่องได้ ไม่ยาวเต็มจอแบบรายการของเบราว์เซอร์
// ค่าที่ส่งไปกับฟอร์มเป็นรูปแบบ "14:30" ผ่าน <input type="hidden" name={name}> ("" = ยังเลือกไม่ครบ)
"use client";

import { useEffect, useRef, useState } from "react";
import { useTranslations } from "next-intl";
import { usePopover } from "./usePopover";

type TimePickerProps = {
  label: string;
  /** ชื่อช่อง ใช้ตอนส่งฟอร์ม */
  name: string;
  /** ค่าเริ่มต้นรูปแบบ "14:30" */
  defaultValue?: string;
  /** ข้อความข้อผิดพลาด (ขอบจะเป็นสีแดง) */
  error?: string;
  onChange?: (value: string) => void;
};

const HOURS = Array.from({ length: 24 }, (_, i) => String(i).padStart(2, "0")); // "00" ถึง "23"
const MINUTES = Array.from({ length: 60 }, (_, i) => String(i).padStart(2, "0")); // "00" ถึง "59"

/** เลื่อนคอลัมน์ให้ตัวเลขที่เลือกอยู่ตรงกลาง (เลื่อนเฉพาะในกล่อง ไม่เลื่อนทั้งหน้า) */
function scrollSelectedToCenter(column: HTMLDivElement | null) {
  const selected = column?.querySelector<HTMLElement>("[aria-pressed='true']");
  if (column && selected) {
    column.scrollTop = selected.offsetTop - column.clientHeight / 2 + selected.clientHeight / 2;
  }
}

export default function TimePicker({ label, name, defaultValue = "", error, onChange }: TimePickerProps) {
  const t = useTranslations("TimePicker");
  // กล่องเลือกเวลาสูงประมาณ 270px (ใช้ตัดสินใจว่าเปิดลงหรือเปิดขึ้น)
  const { wrapperRef, open, setOpen, toggle, placementClass } = usePopover(270);
  const hourColumnRef = useRef<HTMLDivElement>(null);
  const minuteColumnRef = useRef<HTMLDivElement>(null);

  const [initH = "", initM = ""] = /^\d{2}:\d{2}$/.test(defaultValue) ? defaultValue.split(":") : [];
  const [hour, setHour] = useState(initH);
  const [minute, setMinute] = useState(initM);
  const value = hour && minute ? `${hour}:${minute}` : "";

  // เปิดกล่องแล้ว เลื่อนไปที่ค่าที่เลือกไว้
  useEffect(() => {
    if (!open) return;
    scrollSelectedToCenter(hourColumnRef.current);
    scrollSelectedToCenter(minuteColumnRef.current);
  }, [open]);

  function pickHour(next: string) {
    setHour(next);
    if (minute) onChange?.(`${next}:${minute}`);
  }

  function pickMinute(next: string) {
    setMinute(next);
    if (hour) {
      onChange?.(`${hour}:${next}`);
      setOpen(false); // เลือกครบทั้งชั่วโมงและนาทีแล้ว ปิดให้เลย
    }
  }

  // ปุ่มตัวเลขในคอลัมน์ (หน้าตาเหมือนวันที่ในปฏิทิน)
  function optionClass(isSelected: boolean) {
    return `w-full rounded-lg py-1 text-sm tabular-nums transition-colors cursor-pointer ${
      isSelected ? "bg-burgundy font-semibold text-white" : "hover:bg-burgundy-tint"
    }`;
  }

  return (
    <div ref={wrapperRef} className="relative flex flex-col gap-1.5">
      <span className="text-[14px] font-semibold text-ink">{label}</span>
      <input type="hidden" name={name} value={value} />

      {/* ช่องที่แสดงเวลาที่เลือก กดเพื่อเปิดกล่องเลือกเวลา */}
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
        {/* ไอคอนนาฬิกา */}
        <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" className="size-5 shrink-0 text-burgundy" aria-hidden="true">
          <circle cx="10" cy="10" r="7.5" />
          <path d="M10 6v4l2.5 2" />
        </svg>
        <span className={`flex-1 truncate tabular-nums ${hour || minute ? "font-medium" : "text-ink-faint"}`}>
          {hour || minute ? `${hour || "--"} : ${minute || "--"}` : t("placeholder")}
        </span>
        <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" className={`size-4 shrink-0 text-ink-faint transition-transform ${open ? "rotate-180" : ""}`} aria-hidden="true">
          <path d="M4 6l4 4 4-4" />
        </svg>
      </button>

      {/* กล่องเลือกเวลา */}
      {open && (
        <div
          role="dialog"
          aria-label={label}
          className={`absolute left-0 ${placementClass} z-20 w-[200px] rounded-2xl border border-line bg-white p-3 shadow-lg`}
        >
          <div className="grid grid-cols-[1fr_auto_1fr] gap-2">
            {/* คอลัมน์ชั่วโมง */}
            <div>
              <p className="pb-1 text-center text-xs font-medium text-secondary">{t("hour")}</p>
              <div ref={hourColumnRef} className="relative flex h-44 flex-col gap-0.5 overflow-y-auto overscroll-contain pr-1 [scrollbar-width:thin]">
                {HOURS.map((option) => (
                  <button
                    key={option}
                    type="button"
                    onClick={() => pickHour(option)}
                    aria-pressed={hour === option}
                    className={optionClass(hour === option)}
                  >
                    {option}
                  </button>
                ))}
              </div>
            </div>

            <span aria-hidden="true" className="self-center pt-5 font-semibold text-burgundy">:</span>

            {/* คอลัมน์นาที */}
            <div>
              <p className="pb-1 text-center text-xs font-medium text-secondary">{t("minute")}</p>
              <div ref={minuteColumnRef} className="relative flex h-44 flex-col gap-0.5 overflow-y-auto overscroll-contain pr-1 [scrollbar-width:thin]">
                {MINUTES.map((option) => (
                  <button
                    key={option}
                    type="button"
                    onClick={() => pickMinute(option)}
                    aria-pressed={minute === option}
                    className={optionClass(minute === option)}
                  >
                    {option}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* ปุ่มปิด */}
          <div className="mt-2 flex justify-end border-t border-line pt-2">
            <button
              type="button"
              onClick={() => setOpen(false)}
              className="rounded-lg px-3 py-1 text-sm font-semibold text-burgundy hover:bg-burgundy-tint cursor-pointer"
            >
              {t("done")}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
