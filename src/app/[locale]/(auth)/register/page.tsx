// สมัครสมาชิก
"use client";

import { useActionState } from "react";
import FormField from "@/components/FormField";
import Button from "@/components/Button";
import Checkbox from "@/components/Checkbox";
import { useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import { register, type AuthFormState } from "@/server/actions/auth";

export default function RegisterPage() {
  const t = useTranslations("Register");
  const tError = useTranslations("AuthErrors");
  // ส่งฟอร์มไปให้ register() บนเซิร์ฟเวอร์ ถ้าข้อมูลผิดจะได้ state.error กลับมา
  const [state, formAction, isPending] = useActionState<AuthFormState, FormData>(register, {});
  const values = state.values ?? {};

  return (
    <div className="bg-white w-full max-w-[560px] rounded-2xl p-6 shadow">
      <h1 className="font-heading text-2xl font-semibold">
        {t("title")}
      </h1>
      <p className="mt-2 text-muted">{t("subtitle")}</p>

      <form action={formAction} className="mt-4 flex flex-col gap-3">
        <FormField label={t("fullName")} type="text" name="fullName" placeholder={t("fullNamePlaceholder")} defaultValue={values.fullName} required />
        <div className="grid sm:grid-cols-2 gap-4">
          <FormField label={t("studentId")} type="text" name="studentId" placeholder="B69XXXXX" defaultValue={values.studentId} required />
          <FormField label={t("phone")} type="tel" name="phone" placeholder="08X-XXX-XXXX" defaultValue={values.phone} required />
        </div>
        <FormField label={t("email")} type="email" name="email" placeholder="name@g.sut.ac.th" defaultValue={values.email} required />
        <div className="grid sm:grid-cols-2 gap-4">
          <FormField label={t("password")} type="password" name="password" placeholder={t("passwordPlaceholder")} required />
          <FormField label={t("confirmPassword")} type="password" name="confirmPassword" placeholder={t("confirmPlaceholder")} required />
        </div>
        <div className="flex items-center text-sm py-1">
          <Checkbox label={t("consent")} name="consent" required/>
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
      </form>
      <p className="text-center mt-4 text-secondary text-sm">
        {t("haveAccount")}
        <Link href="/login" className="ml-1 text-accent font-semibold hover:underline">
          {t("login")}
        </Link>
      </p>
    </div>
  );
}
