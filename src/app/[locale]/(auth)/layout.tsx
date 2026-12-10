import Image from "next/image";
import { useTranslations } from "next-intl";
import PoloSlideshow from "@/components/PoloSlideshow";
import LanguageToggle from "@/components/LanguageToggle";

export default function AuthLayout({ children }: { children: React.ReactNode }) {
    const t = useTranslations("Auth");
    return (
        <main className="flex flex-1 bg-page">
            {/* แผงซ้าย (จอใหญ่): พื้นเลือดหมู ค้างไว้ตอนเลื่อน + แถบทองด้านขวา */}
            <div className="relative hidden lg:flex w-[42%] max-w-[620px] shrink-0 border-r-[6px] border-gold">
                <div className="sticky top-0 flex h-screen w-full flex-col justify-between overflow-hidden bg-burgundy px-12 py-12 xl:px-16">
                    {/* ตัวอักษร ENGi จาง ๆ เป็นลายพื้นหลัง */}
                    <span
                        aria-hidden="true"
                        className="pointer-events-none select-none absolute -left-6 -bottom-14 font-heading font-bold text-[240px] leading-none text-white/[0.05]"
                    >
                        ENGi
                    </span>

                    <Image
                        src="/ENGi Lettermark-EN-White.png"
                        alt={t("logoAlt")}
                        width={400}
                        height={94}
                        className="relative w-full max-w-[300px] h-auto"
                    />

                    <div className="relative mx-auto w-full max-w-[340px] aspect-[3/4] overflow-hidden rounded-[20px] bg-white shadow-[0_30px_60px_-24px_rgba(0,0,0,0.5)] ring-1 ring-white/20">
                        <PoloSlideshow sizes="340px" priority />
                    </div>

                    <span className="relative block h-[3px] w-12 bg-gold" aria-hidden="true" />
                </div>
            </div>

            {/* แผงขวา: ฟอร์ม */}
            <div className="flex flex-1 flex-col px-5 py-6 sm:px-8">
                <div className="flex items-center justify-between lg:justify-end">
                    {/* มือถือ: โลโก้สีเลือดหมูแทนแผงซ้าย */}
                    <Image
                        src="/ENGi Lettermark-TH-Burgundy.png"
                        alt={t("logoAlt")}
                        width={176}
                        height={40}
                        className="h-8 w-auto lg:hidden"
                    />
                    <LanguageToggle />
                </div>
                <div className="flex flex-1 items-center justify-center py-10">
                    {children}
                </div>
            </div>
        </main>);
}
