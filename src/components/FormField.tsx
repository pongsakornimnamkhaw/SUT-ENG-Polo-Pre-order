"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";

type FormFieldProps = {
    label: string;
    type: string;
    placeholder?: string;
    name?: string;
    defaultValue?: string;
    required?: boolean;
};

/** ไอคอนตา (เปิด = กำลังซ่อนรหัสผ่าน กดเพื่อดู / ตาขีดฆ่า = กำลังแสดงรหัสผ่าน กดเพื่อซ่อน) */
function EyeIcon({ crossed }: { crossed: boolean }) {
    return (
        <svg
            width="20"
            height="20"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.8"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
        >
            <path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7-10-7-10-7Z" />
            <circle cx="12" cy="12" r="3" />
            {crossed && <path d="m3 3 18 18" />}
        </svg>
    );
}

export default function FormField({ label , type , placeholder, name, defaultValue, required = false }: FormFieldProps) {
    const t = useTranslations("FormField");
    // ช่องรหัสผ่านมีปุ่มรูปตาให้กดดูรหัสที่พิมพ์ได้
    const isPassword = type === "password";
    const [visible, setVisible] = useState(false);

    const input = (
        <input
            type={ isPassword && visible ? "text" : type }
            className={`h-12 rounded-[10px] border border-line bg-white px-3.5 text-ink transition-colors hover:border-line-strong placeholder:text-ink-faint ${isPassword ? "w-full pr-11" : ""}`}
            placeholder={ placeholder }
            name={ name }
            defaultValue={ defaultValue }
            required={ required }
        />
    );

    return (
        <label className="flex flex-col gap-1.5">
            <span className="text-[14px] font-semibold text-ink">{label}</span>
            {isPassword ? (
                <span className="relative block">
                    {input}
                    <button
                        type="button"
                        onClick={() => setVisible((v) => !v)}
                        aria-label={ visible ? t("hidePassword") : t("showPassword") }
                        aria-pressed={ visible }
                        className="absolute inset-y-0 right-0 flex w-11 items-center justify-center text-ink-faint hover:text-ink-soft focus-visible:text-ink cursor-pointer"
                    >
                        <EyeIcon crossed={ visible } />
                    </button>
                </span>
            ) : (
                input
            )}
        </label>
    );
}
