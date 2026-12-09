import type React from "react";

type CheckboxProps = {
  label: React.ReactNode;
  required?: boolean;
  /** ชื่อช่อง ใช้ตอนส่งฟอร์ม (ติ๊กแล้วจะส่งค่า "on") */
  name?: string;
  /** โหมด controlled (ถ้าส่ง checked มา จะควบคุมจาก state ภายนอก เช่น ปุ่ม "เข้าใจและยอมรับ" ใน PDPA Modal) */
  checked?: boolean;
  onChange?: (checked: boolean) => void;
};

export default function Checkbox({
  label,
  required = false,
  name,
  checked,
  onChange,
}: CheckboxProps) {
  return (
    <label className="flex items-start gap-2.5 cursor-pointer">
      <span className="relative flex mt-0.5 shrink-0">
        <input
          type="checkbox"
          className="peer appearance-none size-4 rounded border border-line-strong checked:bg-burgundy checked:border-burgundy cursor-pointer"
          required={required}
          name={name}
          {...(checked !== undefined
            ? { checked, onChange: (e) => onChange?.(e.target.checked) }
            : {})}
        />
        <svg
          viewBox="0 0 16 16"
          fill="none"
          stroke="currentColor"
          strokeWidth="2.5"
          className="absolute inset-0 size-4 text-white hidden peer-checked:block pointer-events-none"
        >
          <path d="M4 8.5l2.5 2.5L12 5.5" />
        </svg>
      </span>
      <span className="text-secondary leading-[1.55]">{label}</span>
    </label>
  );
}
