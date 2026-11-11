// กล่อง "สรุปคำสั่งซื้อ" ใช้ร่วมกันในหน้าชำระเงินและหน้าอัปโหลดสลิป
import Image from "next/image";

type OrderSummaryProps = {
    orderId: string;
    size: string;
    quantity: number;
    price: number;
};

export default function OrderSummary({ orderId, size, quantity, price }: OrderSummaryProps) {
    return (
        <div className="rounded-2xl border border-[#E6DDDA] bg-white p-6">
            <h2 className="font-heading text-lg font-semibold">สรุปคำสั่งซื้อ</h2>
            <div className="mt-4 flex items-center gap-4">
                <div className="relative size-16 shrink-0 overflow-hidden rounded-xl bg-[#F7E9EC]">
                    <Image src="/FrontPolo.png" alt="เสื้อโปโลสำนักวิชาฯ" fill sizes="64px" className="object-cover" />
                </div>
                <div>
                    <p className="font-semibold">เสื้อโปโลสำนักวิชาฯ</p>
                    <p className="text-sm text-secondary">
                        ไซซ์ {size} × {quantity}
                    </p>
                </div>
            </div>
            <hr className="mt-4 border-[#E6DDDA]" />
            <div className="mt-4 flex flex-col gap-2 text-sm">
                <div className="flex justify-between">
                    <span className="text-secondary">หมายเลขคำสั่งซื้อ</span>
                    <span className="font-semibold">{orderId}</span>
                </div>
                <div className="flex justify-between">
                    <span className="text-secondary">ราคาต่อตัว</span>
                    <span className="font-semibold">{price} บาท</span>
                </div>
            </div>
            <hr className="mt-4 border-[#E6DDDA]" />
            <div className="mt-4 flex items-baseline justify-between">
                <span className="font-semibold">ยอดที่ต้องชำระ</span>
                <span className="font-heading text-xl font-semibold text-burgundy">
                    {price * quantity} บาท
                </span>
            </div>
        </div>
    );
}
