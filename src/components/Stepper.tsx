import { Fragment } from "react";
import { useTranslations } from "next-intl";

const stepKeys = ["size", "payment", "slip"] as const;

type StepperProps = {
    current: number; // ขั้นตอนปัจจุบัน 1, 2 หรือ 3
};

export default function Stepper({ current }: StepperProps) {
    const t = useTranslations("Stepper");
    const steps = stepKeys.map((key) => t(key));
    return (
        <div className="inline-flex items-center gap-3 rounded-[14px] border border-line bg-white shadow-card px-5 py-3.5 sm:px-6">
            {steps.map((label, index) => {
                const step = index + 1;
                const isDone = step < current;
                const isActive = step === current;
                return (
                    <Fragment key={label}>
                        {index > 0 && <span className={`h-[2px] w-6 sm:w-16 rounded-full ${step <= current ? "bg-burgundy" : "bg-line"}`} />}
                        <div className="flex items-center gap-3">
                            <span
                                className={`flex size-8 shrink-0 items-center justify-center rounded-full font-heading text-sm font-bold ${isDone ? "bg-burgundy text-white" : isActive ? "bg-burgundy text-white ring-4 ring-burgundy-tint" : "bg-surface-sunken text-ink-faint"}`}
                            >
                                {isDone ? (
                                    <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="2.5" className="size-4">
                                        <path d="M4 8.5l2.5 2.5L12 5.5" />
                                    </svg>
                                ) : (
                                    step
                                )}
                            </span>
                            <span className={`hidden sm:inline font-heading text-[14px] ${isActive ? "font-bold text-ink" : isDone ? "font-medium text-ink-soft" : "font-medium text-ink-faint"}`}>
                                {label}
                            </span>
                        </div>
                    </Fragment>
                );
            })}
        </div>
    );
}
