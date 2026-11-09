type FormFieldProps = {
    label: string;
    type: string;
    placeholder?: string;
};

export default function FormField({ label , type , placeholder}: FormFieldProps) {
    return (
        <label className="flex flex-col gap-1">
            <span className="font-medium text-secondary">{ label }</span>
            <input 
                type={ type }
                className="rounded-lg border border-zinc-200 px-3 py-2 placeholder:text-zinc-400"
                placeholder={ placeholder }
            />
        </label>
    );
}