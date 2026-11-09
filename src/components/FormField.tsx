type FormFieldProps = {
    label: string;
    type: string;
    placeholder?: string;
};

export default function FormField({ label , type , placeholder}: FormFieldProps) {
    return (
        <label className="flex flex-col gap-1">
            <span className="font-medium text-lg">{ label }</span>
            <input 
                type={ type }
                className="rounded-lg border border-zinc-200 px-3 py-3 placeholder:text-zinc-400 text-lg"
                placeholder={ placeholder }
            />
        </label>
    );
}