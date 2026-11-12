// สมัครสมาชิก
import FormField from "@/components/FormField";
import Button from "@/components/Button";
import Checkbox from "@/components/Checkbox";
import { useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";

export default function RegisterPage() {
  const t = useTranslations("Register");
  return (
    <div className="bg-white w-full max-w-[560px] rounded-2xl p-6 shadow">
      <h1 className="font-heading text-2xl font-semibold">
        {t("title")}
      </h1>
      <p className="mt-2 text-muted">{t("subtitle")}</p>

      <form className="mt-4 flex flex-col gap-3">
        <FormField label={t("fullName")} type="text" placeholder={t("fullNamePlaceholder")} />
        <div className="grid sm:grid-cols-2 gap-4">
          <FormField label={t("studentId")} type="text" placeholder="B69XXXXX" />
          <FormField label={t("phone")} type="tel" placeholder="08X-XXX-XXXX" />
        </div>
        <FormField label={t("email")} type="email" placeholder="name@g.sut.ac.th" />
        <div className="grid sm:grid-cols-2 gap-4">
          <FormField label={t("password")} type="password" placeholder={t("passwordPlaceholder")} />
          <FormField label={t("confirmPassword")} type="password" placeholder={t("confirmPlaceholder")} />
        </div>
        <div className="flex items-center text-sm py-1">
          <Checkbox label={t("consent")} required/>
        </div>
        <Button
          fullWidth
          label={t("submit")}
          type="submit"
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