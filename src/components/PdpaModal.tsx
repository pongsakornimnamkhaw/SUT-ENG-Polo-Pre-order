"use client";

import { useEffect } from "react";
import { useLocale, useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import { getPdpaDocument } from "@/lib/pdpa";
import PdpaNoticeContent from "@/components/PdpaNoticeContent";

export interface PdpaModalProps {
  open: boolean;
  onClose: () => void;
  /** เรียกเมื่อผู้ใช้กด "เข้าใจและยอมรับ" ใน Modal */
  onAccept: () => void;
}

export default function PdpaModal({ open, onClose, onAccept }: PdpaModalProps) {
  const locale = useLocale();
  const t = useTranslations("PdpaModal");
  const doc = getPdpaDocument(locale);

  useEffect(() => {
    if (!open) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="pdpa-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 sm:p-6 backdrop-blur-[1px]"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="flex max-h-[85vh] w-full max-w-[680px] flex-col overflow-hidden rounded-[20px] border border-line bg-white shadow-2xl">
        {/* Header */}
        <div className="flex items-start justify-between gap-4 border-b border-line px-6 py-4 sm:px-7 sm:py-5">
          <div className="min-w-0">
            <h2
              id="pdpa-modal-title"
              className="font-heading text-[20px] sm:text-[22px] font-bold leading-[1.3] text-ink"
            >
              {doc.title}
            </h2>
            <p className="mt-0.5 text-[13px] text-ink-soft">{doc.subtitle}</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={t("close")}
            className="flex size-9 shrink-0 items-center justify-center rounded-full border border-line bg-white text-ink-soft hover:bg-page hover:text-ink transition-colors cursor-pointer"
          >
            ✕
          </button>
        </div>

        {/* Scrollable Body */}
        <div className="flex-1 overflow-y-auto px-6 py-5 sm:px-7">
          <PdpaNoticeContent locale={locale} compact />
        </div>

        {/* Footer Actions */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-line bg-page px-6 py-4 sm:px-7">
          <Link
            href="/privacy"
            target="_blank"
            rel="noopener noreferrer"
            className="text-[13px] font-semibold text-burgundy underline-offset-4 hover:underline"
          >
            {t("openFullPage")} ↗
          </Link>
          <div className="flex items-center gap-2.5 ml-auto">
            <button
              type="button"
              onClick={onClose}
              className="rounded-[10px] border border-line bg-white px-4 py-2.5 font-heading text-[14px] font-semibold text-ink hover:bg-surface-sunken transition-colors cursor-pointer"
            >
              {t("close")}
            </button>
            <button
              type="button"
              onClick={() => {
                onAccept();
                onClose();
              }}
              className="rounded-[10px] bg-burgundy px-5 py-2.5 font-heading text-[14px] font-semibold text-white hover:bg-burgundy-hover transition-colors cursor-pointer"
            >
              {t("accept")}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
