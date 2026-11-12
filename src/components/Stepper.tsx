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
        <div className="inline-flex items-center gap-3 rounded-2xl border border-[#E6DDDA] bg-white px-6 py-4">
            {steps.map((label, index) => {
                const step = index + 1;
                const isDone = step < current;
                const isActive = step === current;
                return (
                    <Fragment key={label}>
                        {index > 0 && <span className="h-px w-6 sm:w-16 bg-[#E6DDDA]" />}
                        <div className="flex items-center gap-3">
                            <span
                                className={`flex size-8 shrink-0 items-center justify-center rounded-full text-sm font-semibold ${isDone || isActive ? "bg-burgundy text-white" : "bg-[#F3EEEC] text-secondary"}`}
                            >
                                {isDone ? (
                                    <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="2.5" className="size-4">
                                        <path d="M4 8.5l2.5 2.5L12 5.5" />
                                    </svg>
                                ) : (
                                    step
                                )}
                            </span>
                            <span className={`hidden sm:inline text-sm ${isActive ? "font-semibold" : "text-secondary"}`}>
                                {label}
                            </span>
                        </div>
                    </Fragment>
                );
            })}
        </div>
    );
}
