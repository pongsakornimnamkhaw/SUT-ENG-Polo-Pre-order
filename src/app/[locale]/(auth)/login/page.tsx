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
    <div className="w-full max-w-[500px] rounded-2xl bg-white p-8 shadow">
      <h1 className="font-heading text-2xl font-semibold">
        {t("title")}
      </h1>
      <p className="mt-2 text-muted">{t("subtitle")}</p>

      <form action={formAction} className="mt-6 flex flex-col gap-4">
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
          <span className="ml-auto text-accent font-semibold">
            {t("forgot")}
          </span>
        </div>
        {state.error && (
          <p className="rounded-lg bg-[#FCE8E6] px-3 py-2 text-sm text-[#B42318]" role="alert">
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
        <div className="w-full h-[1px] bg-[#E6DDDA] mt-1 rounded-full"></div>
        <p className="text-center mt-1 text-secondary text-sm">
          {t("noAccount")}
          <Link href="/register" className="ml-1 text-accent font-semibold hover:underline">
            {t("register")}
          </Link>
        </p>
      </form>
    </div>
  );
}
