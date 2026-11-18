type CheckboxProps = {
    label: string;
    required?:boolean;
    /** ชื่อช่อง ใช้ตอนส่งฟอร์ม (ติ๊กแล้วจะส่งค่า "on") */
    name?: string;
};

export default function Checkbox({ label , required=false, name }: CheckboxProps) {
    return (
        <label className="flex items-center gap-2">
            <span className="relative flex">
                <input
                    type="checkbox"
                    className="peer appearance-none size-4 rounded border border-line-strong checked:bg-burgundy checked:border-burgundy"
                    required={required}
                    name={name}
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
            <span className="text-secondary">{label}</span>
        </label>
    );
}
