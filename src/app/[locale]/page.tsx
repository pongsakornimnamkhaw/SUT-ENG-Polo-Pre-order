// หน้าแรก / Home
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import ProductCard from "@/components/ProductCard";
import Button from "@/components/Button";
import Link from "next/link";

export default function HomePage() {
  return (
    <div className="flex min-h-screen flex-col bg-page">
      <Header />
      <main className="flex-1 flex flex-col">
        {/* Section 1 */}
        <section className="w-full bg-burgundy flex justify-center">
          <div className="w-full max-w-[1440px] px-6 sm:px-10 lg:px-[120px] py-12 lg:py-[72px]">
            <div className="w-full flex flex-col-reverse lg:flex-row items-center justify-between gap-12 lg:gap-16">
              <div className="flex flex-col gap-6 max-w-xl text-left">
                {/* Status Badge */}
                <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full text-xs font-semibold bg-white/10 text-white border border-white/20 w-fit">
                  <span className="w-2 h-2 rounded-full bg-[#F26522] animate-pulse" />
                  <span>เปิดรับจองแล้ววันนี้ - วัน xx เดือน xx (Pre-Order)</span>
                </div>

                <h1 className="font-heading text-3xl sm:text-4xl lg:text-[44px] font-bold text-white leading-tight flex flex-col gap-1">
                  <span>เสื้อโปโล</span>
                  <span>สำนักวิศวกรรมศาสตร์</span>
                </h1>

                <p className="font-sans text-base sm:text-lg text-white/85 leading-relaxed flex flex-col">
                  <span>เสื้อประจำสำนักวิชาวิศวกรรมศาสตร์ มหาวิทยาลัยเทคโนโลยีสุรนารี</span>
                  <span>สั่งจองเสื้อโปโลประจำสำนักวิชาฯ เสื้อโปโลสีเลือดหมู ขลิบปกสีขาว ปักโลโก้สำนักวิชาวิศวกรรมศาสตร์ มทส. ที่อกซ้าย สั่งจองออนไลน์ได้ทันที</span>
                </p>

                <div className="flex flex-wrap items-center gap-[16px] pt-2">
                  <Link href="/order/size">
                    <Button
                      variant="Secondary"
                      label="สั่งจองเลย"
                      className="!px-[28px] !py-[14px] !bg-white !text-[#800020] hover:!bg-white/90"
                    />
                  </Link>
                  <Link href="/orders">
                    <Button
                      variant="Ghost"
                      label="ตารางไซส์"
                      className="!px-[28px] !py-[14px] !text-white !border-white !border-[1.5px] hover:!bg-white/10"
                    />
                  </Link>
                </div>
              </div>

              {/* Product Card */}
              <div className="flex justify-center lg:justify-end w-full lg:w-auto shrink-0">
                <ProductCard
                  title="เสื้อโปโลวิศวกรรมศาสตร์ 2569"
                  subtitle="รุ่นที่ 34 (B69) · Classic Polo"
                  price="350"
                  badgeText="Pre-Order"
                  actionHref="/order/size"
                  actionLabel="สั่งจองเลย"
                  className="shadow-xl"
                />
              </div>
            </div>
          </div>
        </section>

        {/* Section 2 */}

      </main>

      <Footer />
    </div>
  );
}

