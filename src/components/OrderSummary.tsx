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
        <div className="rounded-[20px] border border-line bg-white shadow-card p-6 sm:p-7">
            <h2 className="font-heading text-[19px] font-bold text-ink">{t("title")}</h2>
            <div className="mt-4 flex items-center gap-4">
                <div className="relative size-16 shrink-0 overflow-hidden rounded-[12px] bg-burgundy-tint ring-1 ring-line">
                    <Image src="/FrontPolo.png" alt={tp("name")} fill sizes="64px" className="object-cover" />
                </div>
                <div>
                    <p className="font-heading font-semibold text-ink">{tp("name")}</p>
                    <p className="text-sm text-secondary">
                        {t("sizeQty", { size, quantity })}
                    </p>
                </div>
            </div>
            <hr className="mt-4 border-line" />
            <div className="mt-4 flex flex-col gap-2 text-sm">
                <div className="flex justify-between">
                    <span className="text-secondary">{t("orderNumber")}</span>
                    <span className="font-heading font-semibold text-ink">{orderId}</span>
                </div>
                <div className="flex justify-between">
                    <span className="text-secondary">{t("unitPrice")}</span>
                    <span className="font-semibold">{tc("baht", { amount: price })}</span>
                </div>
            </div>
            <hr className="mt-4 border-dashed border-line-strong" />
            <div className="mt-4 flex items-baseline justify-between">
                <span className="font-semibold">{t("total")}</span>
                <span className="font-heading text-[26px] font-bold leading-none text-burgundy">
                    {tc("baht", { amount: price * quantity })}
                </span>
            </div>
        </div>
    );
}
