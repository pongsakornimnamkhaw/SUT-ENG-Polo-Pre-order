import { getPdpaDocument } from "@/lib/pdpa";

export default function PdpaNoticeContent({
  locale,
  compact = false,
}: {
  locale: string;
  /** true = แสดงภายใน Modal (ซ่อนหัวข้อใหญ่เพราะ Modal มี header อยู่แล้ว) */
  compact?: boolean;
}) {
  const doc = getPdpaDocument(locale);

  return (
    <div className="flex flex-col gap-5 text-[14px] sm:text-[15px] leading-[1.7] text-ink-soft">
      {!compact && (
        <header className="border-b border-line pb-5">
          <h1 className="font-heading text-[26px] sm:text-[32px] font-bold leading-[1.2] text-ink">
            {doc.title}
          </h1>
          <p className="mt-2 text-[15px] text-ink-soft">{doc.subtitle}</p>
          <p className="mt-2 text-[13px] font-medium text-ink-faint">{doc.effectiveDateLabel}</p>
        </header>
      )}

      {compact && (
        <p className="text-[12px] sm:text-[13px] font-medium text-ink-faint">
          {doc.effectiveDateLabel}
        </p>
      )}

      <p className="text-ink">{doc.intro}</p>

      <div className="flex flex-col gap-5">
        {doc.sections.map((section) => (
          <section key={section.heading} className="flex flex-col gap-2">
            <h2 className="font-heading text-[16px] sm:text-[17px] font-bold text-ink">
              {section.heading}
            </h2>
            {section.body && <p>{section.body}</p>}
            {section.bullets && (
              <ul className="list-disc pl-5 flex flex-col gap-1.5">
                {section.bullets.map((item) => (
                  <li key={item}>{item}</li>
                ))}
              </ul>
            )}
          </section>
        ))}
      </div>

      <div className="rounded-[12px] border border-line bg-page p-4 sm:p-5 flex flex-col gap-1">
        <h3 className="font-heading text-[15px] font-bold text-burgundy">{doc.contactTitle}</h3>
        {doc.contactLines.map((line) => (
          <p key={line} className="text-[13px] sm:text-[14px] text-ink">
            {line}
          </p>
        ))}
      </div>
    </div>
  );
}
