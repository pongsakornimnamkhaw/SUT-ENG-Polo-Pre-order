type FormFieldProps = {
    label: string;
    type: string;
};

export default function FormField({ label , type }: FormFieldProps) {
    return (
        <label className="flex flex-col gap-1">
            <span className="font-medium">{ label }</span>
            <input 
                type={ type }
                className="rounded-lg border border-zinc-300 px-3 py-2"
            />
        </label>
    );
}