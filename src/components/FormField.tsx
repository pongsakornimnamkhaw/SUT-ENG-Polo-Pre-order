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
            className={`h-11 rounded-lg border border-zinc-200 bg-white px-3 placeholder:text-zinc-400 ${isPassword ? "w-full pr-11" : ""}`}
            placeholder={ placeholder }
            name={ name }
            defaultValue={ defaultValue }
            required={ required }
        />
    );

    return (
        <label className="flex flex-col gap-1">
            <span className="font-medium text-secondary">{ label }</span>
            {isPassword ? (
                <span className="relative block">
                    {input}
                    <button
                        type="button"
                        onClick={() => setVisible((v) => !v)}
                        aria-label={ visible ? t("hidePassword") : t("showPassword") }
                        aria-pressed={ visible }
                        className="absolute inset-y-0 right-0 flex w-11 items-center justify-center text-zinc-400 hover:text-zinc-600 focus-visible:text-zinc-700 cursor-pointer"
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
