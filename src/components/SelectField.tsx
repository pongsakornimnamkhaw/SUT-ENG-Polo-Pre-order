type SelectFieldProps = {
    label: string;
    placeholder: string;
    options: { value: string; label: string }[];
    /** ชื่อช่อง ใช้ตอนส่งฟอร์ม */
    name?: string;
};

export default function SelectField({ label, placeholder, options, name }: SelectFieldProps) {
    return (
        <label className="flex flex-col gap-1">
            <span className="font-medium text-secondary">{label}</span>
            <select defaultValue="" name={name} className="h-11 rounded-lg border border-zinc-200 bg-white px-3 invalid:text-zinc-400" required>
                <option value="" disabled>{placeholder}</option>
                {options.map((option) => (
                    <option key={option.value} value={option.value}>
                        {option.label}
                    </option>
                ))}
            </select>
        </label>
    );
}