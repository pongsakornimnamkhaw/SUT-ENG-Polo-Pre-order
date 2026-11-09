import FormField from "@/components/FormField";
import Button from "@/components/Button";
import Image from "next/image";

export default function LoginPage() {
  return (
    <main className="flex flex-1 bg-page">
      
      <div className="bg-burgundy w-2/5 p-12 hidden lg:flex flex-col items-center gap-15">
        <Image
          src="/ENGi Lettermark-EN-White.png"
          alt="โลโก้สำนักวิชาวิศวกรรมศาสตร์"
          width={400}
          height={94}
          className="w-full max-w-100 h-auto"  
        />
        <div className="w-full max-w-90 aspect-[3/4] bg-white rounded-2xl flex flex-col items-center justify-center">
          <span>รูปเสื้อผ้า</span>
        </div>
      </div>

      <div className="flex flex-1 items-center justify-center py-8 px-5">
        <div className="w-full max-w-[500px] rounded-2xl bg-white p-8 shadow">
          <h1 className="font-heading text-2xl font-semibold">
            เข้าสู่ระบบ
          </h1>
          <p className="mt-2 text-muted">สั่งจองเสื้อโปโลสำนักวิชาวิศวกรรมศาสตร์</p>

          <form className="mt-6 flex flex-col gap-4">
            <FormField label="รหัสนักศึกษาหรืออีเมล" type="text" placeholder="B69XXXXX หรือ name@g.sut.ac.th" />
            <FormField label="รหัสผ่าน" type="password" placeholder="••••••••" />
            <Button
              fullWidth
              label="เข้าสู่ระบบ"
            />
          </form>
        </div>
      </div>
    </main>
  );
}
