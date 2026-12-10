// กล่อง "สรุปคำสั่งซื้อ" ใช้ร่วมกันในหน้าชำระเงินและหน้าอัปโหลดสลิป
import Image from "next/image";
import { useTranslations } from "next-intl";
import { getShippingFee, type DeliveryMethod } from "@/lib/pricing";
import { formatFullShippingAddress, type ShippingAddressInput } from "@/lib/shipping";

type OrderSummaryProps = {
    orderId: string;
    size: string;
    quantity: number;
    price: number;
    deliveryMethod?: DeliveryMethod;
    shippingFee?: number;
    shippingInfo?: ShippingAddressInput | null;
};

export default function OrderSummary({
    orderId,
    size,
    quantity,
    price,
    deliveryMethod = "pickup",
    shippingFee,
    shippingInfo,
}: OrderSummaryProps) {
    const t = useTranslations("OrderSummary");
    const td = useTranslations("Delivery");
    const tc = useTranslations("Common");
    const tp = useTranslations("Polo");

    const subtotal = price * quantity;
    const effectiveShippingFee = shippingFee ?? getShippingFee(deliveryMethod);
    const total = subtotal + effectiveShippingFee;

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
                    <span className="font-semibold text-ink">{tc("baht", { amount: price })}</span>
                </div>
                <div className="flex justify-between">
                    <span className="text-secondary">{t("subtotal")}</span>
                    <span className="font-semibold text-ink">{tc("baht", { amount: subtotal })}</span>
                </div>
                <div className="flex justify-between">
                    <span className="text-secondary">{t("deliveryMethod")}</span>
                    <span className="font-semibold text-ink">
                        {deliveryMethod === "shipping" ? td("shippingShort") : td("pickupShort")}
                    </span>
                </div>
                <div className="flex justify-between">
                    <span className="text-secondary">{t("shippingFee")}</span>
                    <span className="font-semibold text-ink">
                        {effectiveShippingFee === 0
                            ? tc("free")
                            : tc("baht", { amount: effectiveShippingFee })}
                    </span>
                </div>
            </div>
            {deliveryMethod === "shipping" && shippingInfo && (
                <div className="mt-4 rounded-[12px] border border-line bg-page p-3.5 text-xs leading-relaxed text-ink-soft">
                    <p className="font-semibold text-ink">{t("shipTo")}</p>
                    <p className="mt-1 font-medium text-ink">
                        {shippingInfo.recipientName} · {shippingInfo.recipientPhone}
                    </p>
                    <p className="mt-0.5 break-words">
                        {formatFullShippingAddress({
                            shippingAddress: shippingInfo.shippingAddress,
                            shippingPostalCode: shippingInfo.shippingPostalCode,
                        })}
                    </p>
                </div>
            )}
            <hr className="mt-4 border-dashed border-line-strong" />
            <div className="mt-4 flex items-baseline justify-between">
                <span className="font-semibold text-ink">{t("total")}</span>
                <span className="font-heading text-[26px] font-bold leading-none text-burgundy">
                    {tc("baht", { amount: total })}
                </span>
            </div>
        </div>
    );
}
