"use client";

import { useActionState, useEffect, useState, useTransition } from "react";
import { useTranslations } from "next-intl";
import Button from "@/components/Button";
import {
  cancelUnverifiedRegistration,
  logout,
  resendEmailOtp,
  verifyEmail,
  type AuthFormState,
} from "@/server/actions/auth";

/** ซ่อนอีเมลบางส่วน: somchai.j@gmail.com → so*****j@gmail.com */
function maskEmail(email: string) {
  const [name, domain] = email.split("@");
  if (!domain || name.length <= 2) return email;
  return `${name.slice(0, 2)}${"*".repeat(Math.max(3, name.length - 3))}${name.slice(-1)}@${domain}`;
}

export default function VerifyEmailForm({
  email,
  initialCooldown,
  hasActiveOtp,
}: {
  email: string;
  initialCooldown: number;
  hasActiveOtp: boolean;
}) {
  const t = useTranslations("VerifyEmail");
  const tError = useTranslations("AuthErrors");
  const [state, formAction, isPending] = useActionState<AuthFormState, FormData>(verifyEmail, {});
  const [resendMessage, setResendMessage] = useState<{ ok: boolean; text: string } | null>(null);
  const [cooldown, setCooldown] = useState(initialCooldown);
  const [otpActive, setOtpActive] = useState(hasActiveOtp);
  const [isResending, startResending] = useTransition();
  const [isCancelling, startCancelling] = useTransition();
  const [isLoggingOut, startLoggingOut] = useTransition();

  // นับถอยหลังปุ่ม "ส่งรหัสอีกครั้ง" ตามเวลาที่เหลือจริงจากฐานข้อมูล
  useEffect(() => {
    if (cooldown <= 0) return;
    const timer = setTimeout(() => setCooldown((s) => s - 1), 1000);
    return () => clearTimeout(timer);
  }, [cooldown]);

  function resend() {
    setResendMessage(null);
    startResending(async () => {
      const result = await resendEmailOtp();
      if (result.ok) {
        setOtpActive(true);
        setResendMessage({ ok: true, text: t("resent") });
        setCooldown(60);
      } else {
        setResendMessage({ ok: false, text: tError(result.error ?? "otp_sendFailed") });
        if (result.retryAfterSeconds) setCooldown(result.retryAfterSeconds);
      }
    });
  }

  return (
    <div className="w-full max-w-[460px] rounded-[20px] border border-line bg-white p-7 sm:p-10 shadow-card">
      <span className="flex size-12 items-center justify-center rounded-full bg-burgundy-tint text-burgundy" aria-hidden="true">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" className="size-6">
          <rect x="3" y="5" width="18" height="14" rx="2" />
          <path d="m3 7 9 6 9-6" />
        </svg>
      </span>
      <h1 className="mt-5 font-heading text-[28px] sm:text-[32px] font-bold leading-[1.2] text-ink">{t("title")}</h1>
      <p className="mt-2 text-[15px] leading-[1.6] text-ink-soft">
        {t("subtitle")} <span className="font-semibold text-ink">{maskEmail(email)}</span>
      </p>

      {!otpActive && !resendMessage && (
        <p role="status" className="mt-4 rounded-[10px] border border-[#F3D9A8] bg-[#FFF4E0] px-3.5 py-2.5 text-sm font-medium text-[#8A4A12]">
          {t("expiredHint")}
        </p>
      )}

      <form action={formAction} onSubmit={() => setResendMessage(null)} className="mt-8 flex flex-col gap-5">
        <label className="flex flex-col gap-1.5">
          <span className="text-[14px] font-semibold text-ink">{t("codeLabel")}</span>
          <input
            name="code"
            inputMode="numeric"
            autoComplete="one-time-code"
            pattern="\d{6}"
            maxLength={6}
            required
            placeholder="••••••"
            className="h-14 rounded-[10px] border border-line bg-white px-4 text-center font-heading text-[26px] font-bold tracking-[0.5em] text-ink transition-colors hover:border-line-strong placeholder:text-line-strong"
          />
        </label>

        {state.error && !resendMessage?.ok && (
          <p role="alert" className="rounded-[10px] border border-[#F5C2C0] bg-[#FCE8E6] px-3.5 py-2.5 text-sm font-medium text-[#B42318]">
            {tError(state.error)}
          </p>
        )}

        <Button fullWidth type="submit" label={t("submit")} isLoading={isPending} disabled={isPending || isCancelling || isLoggingOut} />
      </form>

      <div className="mt-6 flex flex-col items-center gap-2 border-t border-line pt-6 text-sm">
        <p className="text-ink-soft">{t("noCode")}</p>
        <button
          type="button"
          onClick={resend}
          disabled={cooldown > 0 || isResending || isCancelling || isLoggingOut}
          className="font-semibold text-burgundy underline-offset-4 hover:underline disabled:cursor-not-allowed disabled:text-ink-faint disabled:no-underline cursor-pointer"
        >
          {cooldown > 0 ? t("resendIn", { seconds: cooldown }) : t("resend")}
        </button>
        {resendMessage && (
          <p role="status" className={`text-[13px] ${resendMessage.ok ? "text-[#1B7A43]" : "text-[#B42318]"}`}>
            {resendMessage.text}
          </p>
        )}
        <div className="mt-3 flex flex-col items-center gap-1.5">
          <button
            type="button"
            disabled={isCancelling || isLoggingOut || isPending}
            onClick={() => startCancelling(() => cancelUnverifiedRegistration())}
            className="text-[13px] font-medium text-[#B42318] underline-offset-4 hover:underline disabled:opacity-50 cursor-pointer"
          >
            {isCancelling ? t("cancelling") : t("wrongEmail")}
          </button>
          <button
            type="button"
            disabled={isCancelling || isLoggingOut || isPending}
            onClick={() => startLoggingOut(() => logout())}
            className="text-[13px] text-ink-faint underline-offset-4 hover:underline disabled:opacity-50 cursor-pointer"
          >
            {t("logoutLater")}
          </button>
        </div>
      </div>
    </div>
  );
}
