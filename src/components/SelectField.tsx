type FormFieldProps = {
    label: string;
    placeholder?: string;
    options: string;
};

const major = [
  { value: "CPE", label: "วิศวกรรมคอมพิวเตอร์" },
  { value: "ME", label: "วิศวกรรมเครื่องกล" },
];



export default function FormField({ label , type , placeholder}: FormFieldProps) {
    return (
        <label className="flex flex-col gap-1">
              <span className="font-medium">ชั้นปี</span>
              <select defaultValue="" className="rounded-lg border border-zinc-300 px-3 py-2">
                {sizes.map((size) => (
                    <option key={size.value} value={size.value}>
                        {size.label}
                    </option>
                ))}

              </select> 
        </label>
    );
}