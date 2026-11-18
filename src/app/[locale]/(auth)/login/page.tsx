"use client";

import { useActionState } from "react";
import FormField from "@/components/FormField";
import Button from "@/components/Button";
import Checkbox from "@/components/Checkbox";
import { useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import { login, type AuthFormState } from "@/server/actions/auth";

export default function LoginPage() {
  const t = useTranslations("Login");
  const tError = useTranslations("AuthErrors");
  // useActionState: กดปุ่มแล้วส่งฟอร์มไปให้ login() บนเซิร์ฟเวอร์
  // state = ผลลัพธ์ที่ส่งกลับมา (เช่น รหัสข้อผิดพลาด), isPending = กำลังรอเซิร์ฟเวอร์ตอบ
  const [state, formAction, isPending] = useActionState<AuthFormState, FormData>(login, {});

  return (
    <div className="w-full max-w-[460px] rounded-[20px] border border-line bg-white p-7 sm:p-10 shadow-card">
      <h1 className="font-heading text-[28px] sm:text-[32px] font-bold leading-[1.2] text-ink">
        {t("title")}
      </h1>
      <p className="mt-2 text-[15px] leading-[1.6] text-ink-soft">{t("subtitle")}</p>

      <form action={formAction} className="mt-8 flex flex-col gap-5">
        <FormField
          label={t("idLabel")}
          type="text"
          name="identifier"
          placeholder={t("idPlaceholder")}
          defaultValue={state.values?.identifier}
          required
        />
        <FormField label={t("password")} type="password" name="password" placeholder="••••••••" required />
        <div className="flex items-center text-sm py-1">
          <Checkbox label={t("remember")} name="remember" />
          <span className="ml-auto text-ink-faint font-medium">
            {t("forgot")}
          </span>
        </div>
        {state.error && (
          <p className="flex items-start gap-2 rounded-[10px] border border-[#F5C2C0] bg-[#FCE8E6] px-3.5 py-2.5 text-sm font-medium text-[#B42318]" role="alert">
            {tError(state.error)}
          </p>
        )}
        <Button
          fullWidth
          label={t("submit")}
          type="submit"
          isLoading={isPending}
          disabled={isPending}
        />
        <div className="w-full h-px bg-line mt-1"></div>
        <p className="text-center mt-1 text-secondary text-sm">
          {t("noAccount")}
          <Link href="/register" className="ml-1 text-burgundy font-semibold underline-offset-4 hover:underline">
            {t("register")}
          </Link>
        </p>
      </form>
    </div>
  );
}
