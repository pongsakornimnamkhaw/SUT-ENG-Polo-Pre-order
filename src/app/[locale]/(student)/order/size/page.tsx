// เลือกไซซ์
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import Button from "@/components/Button";
import Stepper from "@/components/Stepper";

const features = [
  "สีเลือดหมู ปกขลิบสีขาว",
  "ปักโลโก้สำนักวิชาฯ ที่อกซ้าย",
  "ปักข้อความ Institute of Engineering, SUT ที่แขน",
];
const sizes = ["S", "M", "L", "XL", "2XL", "3XL"];
const selectedSize = "M";

const price = 350;
const quantity = 1;

export default function SelectSizePage() {
  return (
    <div className="flex flex-col min-h-screen bg-page">
      <Header />
      <main className="flex-1">
        <div className="mx-auto max-w-[1440px] px-6 lg:px-[120px] py-8">
          <div>
            <Stepper current={1} />
          </div>

          <div className="mt-6 lg:mt-8 grid gap-6 lg:grid-cols-2 lg:grid-rows-[auto_1fr] lg:gap-x-14 lg:gap-y-0">
            {/* ชื่อเสื้อ + ราคา (มือถือ: อยู่บนสุด / จอใหญ่: ขวาบน) */}
            <div className="lg:col-start-2 lg:row-start-1">
              <h1 className="lg:mt-4 font-display text-[44px] sm:text-6xl lg:text-7xl font-medium leading-[0.95] tracking-tight">
                Engineering{" "}
                <span className="italic text-burgundy lg:block">Polo.</span>
              </h1>
              <p className="mt-3 text-secondary lg:text-lg">
                เสื้อโปโลสำนักวิชาวิศวกรรมศาสตร์ มทส.
              </p>
              <div className="mt-3 lg:mt-5 flex items-baseline gap-2">
                <span className="font-heading text-[32px] lg:text-[40px] font-semibold text-accent">
                  {price}
                </span>
                <span className="text-secondary">
                  บาท / ตัว
                </span>
              </div>
            </div>

            {/* รูปเสื้อ (มือถือ: ใต้ชื่อ / จอใหญ่: ซ้ายเต็มความสูง) */}
            <div className="lg:col-start-1 lg:row-start-1 lg:row-span-2">
              <div className="flex aspect-[27/25] items-center justify-center rounded-2xl bg-[#F7E9EC] text-center text-sm text-burgundy">
                รูปเสื้อด้านหน้า<br />(วางรูปจริงที่นี่)
              </div>
              <div className="mt-4 flex gap-3">
                <div className="flex h-[140px] w-[112px] items-center justify-center rounded-xl border-2 border-burgundy bg-[#F7E9EC] text-center text-xs text-burgundy">
                  รูปเสื้อด้านหน้า<br />(วางรูปจริงที่นี่)
                </div>
                <div className="flex h-[140px] w-[112px] items-center justify-center rounded-xl border-2 border-transparent bg-[#F7E9EC] text-center text-xs text-burgundy">
                  รูปเสื้อด้านหลัง<br />(วางรูปจริงที่นี่)
                </div>
              </div>
            </div>

            {/* เลือกไซซ์ จำนวน สรุป ปุ่ม (มือถือ: ใต้รูป / จอใหญ่: ขวาล่าง) */}
            <div className="lg:col-start-2 lg:row-start-2">
              <hr className="lg:mt-6 border-[#E6DDDA]" />
              <div className="mt-6 flex items-baseline gap-2">
                <span className="font-heading text-lg font-semibold">เลือกไซซ์</span>
                <span className="text-sm text-secondary">เลือกแล้ว: {selectedSize}</span>
                <span className="ml-auto text-sm font-semibold text-burgundy">ดูตารางไซซ์</span>
              </div>
              <div className="mt-3 grid grid-cols-3 sm:grid-cols-6 gap-2">
                {sizes.map((size) => (
                  <button key={size} type="button" className={`h-12 rounded-xl border font-semibold cursor-pointer
                    ${size === selectedSize ? "bg-burgundy text-white border-burgundy":"bg-white border-[#E6DDDA]"}`
                  }>
                    {size}
                  </button>
                ))}
              </div>
              <div className="mt-6 flex items-center justify-between">
                <span className="font-heading text-lg font-semibold">จำนวน</span>
                <div className="inline-flex items-center rounded-xl border border-[#E6DDDA] bg-white">
                  <button type="button" className="size-11 text-xl cursor-pointer">-</button>
                  <span className="w-10 text-center font-semibold">{quantity}</span>
                  <button type="button" className="size-11 text-xl cursor-pointer">+</button>
                </div>
              </div>

              {/* กล่องสรุป */}
              <div className="mt-6 flex flex-col gap-2 rounded-2xl border border-[#E6DDDA] bg-white px-5 py-4">
                <div className="flex justify-between text-sm text-secondary">
                  <span>เสื้อโปโล ไซซ์ {selectedSize} × {quantity}</span>
                  <span>{price * quantity} บาท</span>
                </div>
                <div className="flex items-baseline justify-between">
                  <span className="font-semibold">ยอดที่ต้องชำระ</span>
                  <span className="font-heading text-xl font-semibold text-accent">{price * quantity} บาท</span>
                </div>
              </div>

              <Button fullWidth label="ถัดไป: ชำระเงิน" className="mt-4" />
            </div>
          </div>

          {/* รายละเอียดเสื้อ */}
          <section className="mt-16 border-t border-[#E6DDDA] pt-12">
            <div className="flex items-center gap-3 text-xs font-semibold tracking-[0.2em] text-burgundy">
              <span className="h-px w-10 bg-burgundy" />
              GARMENT DETAILS
            </div>
            <h2 className="mt-3 font-heading text-3xl font-semibold">รายละเอียดเสื้อ</h2>
            <div className="mt-8 grid gap-5 sm:grid-cols-3">
              {features.map((feature) => (
                <div key={feature}>
                  <div className="flex aspect-[510/197] items-center justify-center rounded-xl bg-[#F7E9EC] text-center text-sm text-burgundy">
                    (วางรูปจริงที่นี่)
                  </div>
                  <p className="mt-3 font-semibold">{feature}</p>
                </div>
              ))}
            </div>
          </section>
        </div>
      </main>
      <Footer />
    </div>
  );
}