type SelectFieldProps = {
    label: string;
    placeholder: string;
    options: { value: string; label: string }[];
};

export default function SelectField({ label, placeholder, options }: SelectFieldProps) {
    return (
        <label className="flex flex-col gap-1">
            <span className="font-medium text-secondary">{label}</span>
            <select defaultValue="" className="h-11 rounded-lg border border-zinc-200 bg-white px-3 invalid:text-zinc-400" required>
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