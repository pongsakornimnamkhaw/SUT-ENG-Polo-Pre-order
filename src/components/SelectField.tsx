// ช่องเลือกจากรายการ ตกแต่งตามสไตล์เว็บ (คู่กับ DatePicker / TimePicker)
// แทน <select> ของเบราว์เซอร์ ซึ่งรายการที่เด้งลงมาตกแต่งไม่ได้
// ค่าที่ส่งไปกับฟอร์มอยู่ใน <input type="hidden" name={name}> ("" = ยังไม่เลือก)
"use client";

import { useState } from "react";
import { usePopover } from "./usePopover";

type SelectFieldProps = {
    label: string;
    placeholder: string;
    options: { value: string; label: string }[];
    /** ชื่อช่อง ใช้ตอนส่งฟอร์ม */
    name?: string;
    /** ค่าเริ่มต้น */
    defaultValue?: string;
    /** ไอคอนหน้าช่อง (ไม่ใส่ก็ได้) */
    icon?: React.ReactNode;
    /** ข้อความข้อผิดพลาด (ขอบจะเป็นสีแดง) */
    error?: string;
    onChange?: (value: string) => void;
};

export default function SelectField({ label, placeholder, options, name, defaultValue = "", icon, error, onChange }: SelectFieldProps) {
    // รายการสูงสุดประมาณ 230px (ใช้ตัดสินใจว่าเปิดลงหรือเปิดขึ้น)
    const { wrapperRef, open, setOpen, toggle, placementClass } = usePopover(230);
    const [value, setValue] = useState(defaultValue);
    const selected = options.find((option) => option.value === value);

    function pick(next: string) {
        setValue(next);
        setOpen(false);
        onChange?.(next);
    }

    return (
        <div ref={wrapperRef} className="relative flex flex-col gap-1.5">
            <span className="text-[14px] font-semibold text-ink">{label}</span>
            <input type="hidden" name={name} value={value} />

            {/* ช่องที่แสดงค่าที่เลือก กดเพื่อเปิดรายการ */}
            <button
                type="button"
                onClick={toggle}
                aria-haspopup="listbox"
                aria-expanded={open}
                className={`flex h-12 items-center gap-2 rounded-[10px] border bg-white px-3.5 text-left transition-colors cursor-pointer ${
                    error
                        ? "border-[#B42318]"
                        : open
                          ? "border-burgundy ring-2 ring-burgundy/15"
                          : "border-line hover:border-burgundy/40"
                }`}
            >
                {icon}
                <span className={`flex-1 truncate ${selected ? "font-medium" : "text-ink-faint"}`}>
                    {selected ? selected.label : placeholder}
                </span>
                <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" className={`size-4 shrink-0 text-ink-faint transition-transform ${open ? "rotate-180" : ""}`} aria-hidden="true">
                    <path d="M4 6l4 4 4-4" />
                </svg>
            </button>

            {/* รายการให้เลือก (สูงสุดประมาณ 6 แถว เกินนั้นเลื่อนในกล่อง) */}
            {open && (
                <div
                    role="listbox"
                    aria-label={label}
                    className={`absolute left-0 right-0 ${placementClass} z-20 max-h-56 overflow-y-auto overscroll-contain [scrollbar-width:thin] rounded-2xl border border-line bg-white p-2 shadow-lg`}
                >
                    {options.map((option) => {
                        const isSelected = option.value === value;
                        return (
                            <button
                                key={option.value}
                                type="button"
                                role="option"
                                aria-selected={isSelected}
                                onClick={() => pick(option.value)}
                                className={`flex w-full items-center justify-between rounded-lg px-3 py-2 text-left transition-colors cursor-pointer ${
                                    isSelected ? "bg-burgundy font-semibold text-white" : "hover:bg-burgundy-tint"
                                }`}
                            >
                                {option.label}
                                {/* เครื่องหมายถูกหน้าตัวที่เลือก */}
                                {isSelected && (
                                    <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" className="size-4 shrink-0" aria-hidden="true">
                                        <path d="M3.5 8.5l3 3 6-7" />
                                    </svg>
                                )}
                            </button>
                        );
                    })}
                </div>
            )}
        </div>
    );
}
