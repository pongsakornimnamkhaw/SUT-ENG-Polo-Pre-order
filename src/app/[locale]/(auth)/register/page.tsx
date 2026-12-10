// สมัครสมาชิก (รองรับทั้งนักศึกษา มทส. และบุคคลภายนอก พร้อมเอกสารสิทธิ์ PDPA)
"use client";

import { useActionState, useState } from "react";
import FormField from "@/components/FormField";
import Button from "@/components/Button";
import Checkbox from "@/components/Checkbox";
import PdpaModal from "@/components/PdpaModal";
import { useCurrentUser } from "@/components/CurrentUserProvider";
import { useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import { register, type AuthFormState } from "@/server/actions/auth";

export default function RegisterPage() {
  const t = useTranslations("Register");
  const tError = useTranslations("AuthErrors");
  const currentUser = useCurrentUser();
  // ส่งฟอร์มไปให้ register() บนเซิร์ฟเวอร์ ถ้าข้อมูลผิดจะได้ state.error กลับมา
  const [state, formAction, isPending] = useActionState<AuthFormState, FormData>(register, {});
  const values = state.values ?? {};
  const [applicantType, setApplicantType] = useState<"student" | "external">("student");
  const [consentChecked, setConsentChecked] = useState(false);
  const [isPdpaOpen, setIsPdpaOpen] = useState(false);

  const isExternal = applicantType === "external";

  return (
    <div className="bg-white w-full max-w-[600px] rounded-[20px] border border-line p-7 sm:p-10 shadow-card">
      <h1 className="font-heading text-[28px] sm:text-[32px] font-bold leading-[1.2] text-ink">
        {t("title")}
      </h1>
      <p className="mt-2 text-[15px] leading-[1.6] text-ink-soft">{t("subtitle")}</p>

      {currentUser?.needsEmailVerification && (
        <div
          role="status"
          className="mt-5 flex flex-col gap-2.5 rounded-[12px] border border-[#F3D9A8] bg-[#FFF4E0] px-4 py-3 text-sm text-[#8A4A12]"
        >
          <p className="font-medium leading-[1.6]">
            {t("unverifiedSessionNotice", { email: currentUser.email })}
          </p>
          <Link
            href="/verify-email"
            className="self-start rounded-[8px] bg-burgundy px-3.5 py-1.5 text-[13px] font-semibold text-white hover:bg-burgundy-hover transition-colors"
          >
            {t("goToVerify")}
          </Link>
        </div>
      )}

      <form action={formAction} className="mt-7 flex flex-col gap-5">
        {/* เลือกประเภทผู้สมัคร: นักศึกษา มทส. / บุคคลภายนอก */}
        <input type="hidden" name="applicantType" value={applicantType} />
        <div className="flex flex-col gap-2">
          <span className="text-[14px] font-semibold text-ink">{t("applicantTypeLabel")}</span>
          <div
            role="radiogroup"
            aria-label={t("applicantTypeLabel")}
            className="grid grid-cols-2 gap-1.5 rounded-[12px] border border-line bg-page p-1"
          >
            <button
              type="button"
              role="radio"
              aria-checked={!isExternal}
              onClick={() => setApplicantType("student")}
              className={`rounded-[9px] px-3 py-2.5 font-heading text-[14px] font-semibold transition-all cursor-pointer ${
                !isExternal
                  ? "bg-burgundy text-white shadow-sm"
                  : "text-ink-soft hover:text-ink hover:bg-white/60"
              }`}
            >
              {t("typeStudent")}
            </button>
            <button
              type="button"
              role="radio"
              aria-checked={isExternal}
              onClick={() => setApplicantType("external")}
              className={`rounded-[9px] px-3 py-2.5 font-heading text-[14px] font-semibold transition-all cursor-pointer ${
                isExternal
                  ? "bg-burgundy text-white shadow-sm"
                  : "text-ink-soft hover:text-ink hover:bg-white/60"
              }`}
            >
              {t("typeExternal")}
            </button>
          </div>
          {isExternal && (
            <p className="text-[13px] leading-[1.5] text-ink-soft">{t("externalHint")}</p>
          )}
        </div>

        <FormField
          label={t("fullName")}
          type="text"
          name="fullName"
          placeholder={t("fullNamePlaceholder")}
          defaultValue={values.fullName}
          required
        />

        {!isExternal ? (
          <div className="grid sm:grid-cols-2 gap-4">
            <FormField
              label={t("studentId")}
              type="text"
              name="studentId"
              placeholder="B69XXXXX"
              defaultValue={values.studentId}
              required
            />
            <FormField
              label={t("phone")}
              type="tel"
              name="phone"
              placeholder="08X-XXX-XXXX"
              defaultValue={values.phone}
              required
            />
          </div>
        ) : (
          <FormField
            label={t("phone")}
            type="tel"
            name="phone"
            placeholder="08X-XXX-XXXX"
            defaultValue={values.phone}
            required
          />
        )}

        <FormField
          label={t("email")}
          type="email"
          name="email"
          placeholder={isExternal ? t("emailPlaceholderExternal") : "name@g.sut.ac.th"}
          defaultValue={values.email}
          required
        />

        <div className="grid sm:grid-cols-2 gap-4">
          <FormField
            label={t("password")}
            type="password"
            name="password"
            placeholder={t("passwordPlaceholder")}
            required
          />
          <FormField
            label={t("confirmPassword")}
            type="password"
            name="confirmPassword"
            placeholder={t("confirmPlaceholder")}
            required
          />
        </div>

        <div className="rounded-[12px] border border-line bg-page/70 px-3.5 py-3 text-sm">
          <Checkbox
            name="consent"
            required
            checked={consentChecked}
            onChange={setConsentChecked}
            label={
              <span>
                {t("consentPrefix")}{" "}
                <button
                  type="button"
                  onClick={(e) => {
                    e.preventDefault();
                    e.stopPropagation();
                    setIsPdpaOpen(true);
                  }}
                  className="inline font-semibold text-burgundy underline underline-offset-4 hover:text-burgundy-hover cursor-pointer"
                >
                  {t("readPdpa")}
                </button>
              </span>
            }
          />
        </div>

        {state.error && (
          <p
            className="flex items-start gap-2 rounded-[10px] border border-[#F5C2C0] bg-[#FCE8E6] px-3.5 py-2.5 text-sm font-medium text-[#B42318]"
            role="alert"
          >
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

      <p className="text-center mt-6 pt-6 border-t border-line text-secondary text-sm">
        {t("haveAccount")}
        <Link href="/login" className="ml-1 text-burgundy font-semibold underline-offset-4 hover:underline">
          {t("login")}
        </Link>
      </p>

      <PdpaModal
        open={isPdpaOpen}
        onClose={() => setIsPdpaOpen(false)}
        onAccept={() => setConsentChecked(true)}
      />
    </div>
  );
}
