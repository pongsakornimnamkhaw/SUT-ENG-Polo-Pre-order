import Image from "next/image";
import { useTranslations } from "next-intl";
import PoloSlideshow from "@/components/PoloSlideshow";
import LanguageToggle from "@/components/LanguageToggle";

export default function AuthLayout({ children }: { children: React.ReactNode }) {
    const t = useTranslations("Auth");
    return (
        <main className="flex flex-1 bg-page">
            <div className="bg-burgundy w-2/5 p-12 hidden lg:flex flex-col items-center gap-15">
                <Image
                    src="/ENGi Lettermark-EN-White.png"
                    alt={t("logoAlt")}
                    width={400}
                    height={94}
                    className="w-full max-w-100 h-auto"
                />
                <div className="relative w-full max-w-90 aspect-[3/4] overflow-hidden bg-white rounded-2xl">
                    <PoloSlideshow sizes="360px" priority />
                </div>
            </div>
            <div className="flex flex-1 flex-col px-5 py-6">
                <div className="flex justify-end">
                    <LanguageToggle />
                </div>
                <div className="flex flex-1 items-center justify-center py-8">
                    {children}
                </div>
            </div>
        </main>);
}
