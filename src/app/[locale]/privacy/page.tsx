import type { Metadata } from "next";
import { getLocale, getTranslations } from "next-intl/server";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import PdpaNoticeContent from "@/components/PdpaNoticeContent";
import { Link } from "@/i18n/navigation";
import { getPdpaDocument } from "@/lib/pdpa";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  const doc = getPdpaDocument(locale);
  return {
    title: `${doc.title} · ENG Polo`,
    description: doc.subtitle,
  };
}

export default async function PrivacyPage() {
  const locale = await getLocale();
  const t = await getTranslations("PdpaModal");

  return (
    <div className="min-h-screen flex flex-col bg-page">
      <Header />
      <main className="flex-1 w-full max-w-[860px] mx-auto px-4 sm:px-6 md:px-10 py-10 sm:py-14">
        <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 text-[14px] font-semibold text-burgundy hover:underline underline-offset-4"
          >
            ← {t("backToHome")}
          </Link>
          <Link
            href="/register"
            className="inline-flex items-center rounded-[10px] border border-line bg-white px-3.5 py-2 text-[13px] font-semibold text-ink hover:bg-surface-sunken transition-colors"
          >
            {t("backToRegister")}
          </Link>
        </div>

        <article className="rounded-[20px] border border-line bg-white p-6 sm:p-10 shadow-card">
          <PdpaNoticeContent locale={locale} />
        </article>
      </main>
      <Footer />
    </div>
  );
}
