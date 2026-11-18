// ปุ่มดาวน์โหลดไฟล์ Excel (ใช้ <a> ธรรมดา เพราะเป็นการดาวน์โหลดไฟล์ ไม่ใช่เปลี่ยนหน้า)
export interface ExportExcelButtonProps {
  href?: string;
  label?: string;
  className?: string;
}

export default function ExportExcelButton({
  href = "/api/admin/orders/export",
  label = "ส่งออก Excel",
  className = "",
}: ExportExcelButtonProps) {
  return (
    <a
      href={href}
      download
      className={`inline-flex items-center justify-center gap-2 h-[42px] px-4 rounded-[10px] bg-burgundy text-white font-sans font-semibold text-[14px] hover:bg-burgundy-hover transition-colors shrink-0 self-start sm:self-auto no-underline ${className}`}
    >
      <svg
        width="18"
        height="18"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
      >
        <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
        <polyline points="7 10 12 15 17 10" />
        <line x1="12" y1="15" x2="12" y2="3" />
      </svg>
      {label}
    </a>
  );
}
