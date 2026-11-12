import FormField from "@/components/FormField";
import Button from "@/components/Button";
import Checkbox from "@/components/Checkbox";
import { useLocale, useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";

export default function LoginPage() {
  const t = useTranslations("Login");
  const locale = useLocale();
  return (
    <div className="w-full max-w-[500px] rounded-2xl bg-white p-8 shadow">
      <h1 className="font-heading text-2xl font-semibold">
        {t("title")}
      </h1>
      <p className="mt-2 text-muted">{t("subtitle")}</p>

      <form action={`/${locale}`} className="mt-6 flex flex-col gap-4">
        <FormField label={t("idLabel")} type="text" placeholder={t("idPlaceholder")} />
        <FormField label={t("password")} type="password" placeholder="••••••••" />
        <div className="flex items-center text-sm py-1">
          <Checkbox label={t("remember")}/>
          <span className="ml-auto text-accent font-semibold">
            {t("forgot")}
          </span>
        </div>
        <Button
          fullWidth
          label={t("submit")}
          type="submit"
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