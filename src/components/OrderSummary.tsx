// กล่อง "สรุปคำสั่งซื้อ" ใช้ร่วมกันในหน้าชำระเงินและหน้าอัปโหลดสลิป
import Image from "next/image";
import { useTranslations } from "next-intl";

type OrderSummaryProps = {
    orderId: string;
    size: string;
    quantity: number;
    price: number;
};

export default function OrderSummary({ orderId, size, quantity, price }: OrderSummaryProps) {
    const t = useTranslations("OrderSummary");
    const tc = useTranslations("Common");
    const tp = useTranslations("Polo");
    return (
        <div className="rounded-2xl border border-[#E6DDDA] bg-white p-6">
            <h2 className="font-heading text-lg font-semibold">{t("title")}</h2>
            <div className="mt-4 flex items-center gap-4">
                <div className="relative size-16 shrink-0 overflow-hidden rounded-xl bg-[#F7E9EC]">
                    <Image src="/FrontPolo.png" alt={tp("name")} fill sizes="64px" className="object-cover" />
                </div>
                <div>
                    <p className="font-semibold">{tp("name")}</p>
                    <p className="text-sm text-secondary">
                        {t("sizeQty", { size, quantity })}
                    </p>
                </div>
            </div>
            <hr className="mt-4 border-[#E6DDDA]" />
            <div className="mt-4 flex flex-col gap-2 text-sm">
                <div className="flex justify-between">
                    <span className="text-secondary">{t("orderNumber")}</span>
                    <span className="font-semibold">{orderId}</span>
                </div>
                <div className="flex justify-between">
                    <span className="text-secondary">{t("unitPrice")}</span>
                    <span className="font-semibold">{tc("baht", { amount: price })}</span>
                </div>
            </div>
            <hr className="mt-4 border-[#E6DDDA]" />
            <div className="mt-4 flex items-baseline justify-between">
                <span className="font-semibold">{t("total")}</span>
                <span className="font-heading text-xl font-semibold text-burgundy">
                    {tc("baht", { amount: price * quantity })}
                </span>
            </div>
        </div>
    );
}
