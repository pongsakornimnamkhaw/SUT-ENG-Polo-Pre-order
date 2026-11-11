type FormFieldProps = {
    label: string;
    type: string;
    placeholder?: string;
    name?: string;
    defaultValue?: string;
    required?: boolean;
};

export default function FormField({ label , type , placeholder, name, defaultValue, required = false }: FormFieldProps) {
    return (
        <label className="flex flex-col gap-1">
            <span className="font-medium text-secondary">{ label }</span>
            <input
                type={ type }
                className="h-11 rounded-lg border border-zinc-200 bg-white px-3 placeholder:text-zinc-400"
                placeholder={ placeholder }
                name={ name }
                defaultValue={ defaultValue }
                required={ required }
            />
        </label>
    );
}
