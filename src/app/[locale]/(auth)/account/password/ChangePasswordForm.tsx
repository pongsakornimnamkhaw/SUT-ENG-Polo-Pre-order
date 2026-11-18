"use client";

import { useActionState } from "react";
import { useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import FormField from "@/components/FormField";
import Button from "@/components/Button";
import { changePassword, type AuthFormState } from "@/server/actions/auth";

export default function ChangePasswordForm({ forced, isAdmin }: { forced: boolean; isAdmin: boolean }) {
  const t = useTranslations("ChangePassword");
  const tError = useTranslations("AuthErrors");
  const [state, formAction, isPending] = useActionState<AuthFormState, FormData>(changePassword, {});

  return (
    <div className="w-full max-w-[460px] rounded-[20px] border border-line bg-white p-7 sm:p-10 shadow-card">
      <h1 className="font-heading text-[28px] sm:text-[32px] font-bold leading-[1.2] text-ink">{t("title")}</h1>
      <p className="mt-2 text-[15px] leading-[1.6] text-ink-soft">{forced ? t("forcedSubtitle") : t("subtitle")}</p>

      {state.ok ? (
        <div className="mt-8 flex flex-col gap-5">
          <p role="status" className="rounded-[10px] border border-[#BFE3CC] bg-[#E4F3EA] px-3.5 py-3 text-sm font-medium text-[#1B7A43]">
            {t("success")}
          </p>
          <Link href={isAdmin ? "/admin" : "/"} className="text-center text-sm font-semibold text-burgundy underline-offset-4 hover:underline">
            {t("back")}
          </Link>
        </div>
      ) : (
        <form action={formAction} className="mt-8 flex flex-col gap-5">
          <FormField label={t("current")} type="password" name="currentPassword" required />
          <FormField label={t("new")} type="password" name="newPassword" required />
          <FormField label={t("confirm")} type="password" name="confirmPassword" required />
          {state.error && (
            <p className="rounded-[10px] border border-[#F5C2C0] bg-[#FCE8E6] px-3.5 py-2.5 text-sm font-medium text-[#B42318]" role="alert">
              {tError(state.error)}
            </p>
          )}
          <Button fullWidth type="submit" label={t("submit")} isLoading={isPending} disabled={isPending} />
          {/* บังคับเปลี่ยน = ห้ามออกจากหน้านี้ก่อน (หน้าแอดมินจะพากลับมาอยู่ดี) */}
          {!forced && (
            <Link href={isAdmin ? "/admin" : "/"} className="text-center text-sm font-semibold text-ink-soft underline-offset-4 hover:underline">
              {t("back")}
            </Link>
          )}
        </form>
      )}
    </div>
  );
}
