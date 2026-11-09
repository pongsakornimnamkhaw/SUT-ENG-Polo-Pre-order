import FormField from "@/components/FormField";
import Button from "@/components/Button";
import Checkbox from "@/components/Checkbox";
import Link from "next/link";

export default function LoginPage() {
  return (
    <div className="w-full max-w-[500px] rounded-2xl bg-white p-8 shadow">
      <h1 className="font-heading text-2xl font-semibold">
        เข้าสู่ระบบ
      </h1>
      <p className="mt-2 text-muted">สั่งจองเสื้อโปโลสำนักวิชาวิศวกรรมศาสตร์</p>

      <form action="/th" className="mt-6 flex flex-col gap-4">
        <FormField label="รหัสนักศึกษาหรืออีเมล" type="text" placeholder="B69XXXXX หรือ name@g.sut.ac.th" />
        <FormField label="รหัสผ่าน" type="password" placeholder="••••••••" />
        <div className="flex items-center text-sm py-1">
          <Checkbox label="จดจำฉันไว้"/>
          <span className="ml-auto text-accent font-semibold">
            ลืมรหัสผ่าน
          </span>
        </div>
        <Button
          fullWidth
          label="เข้าสู่ระบบ"
          type="submit"
        />
        <div className="w-full h-[1px] bg-[#E6DDDA] mt-1 rounded-full"></div>
        <p className="text-center mt-1 text-secondary text-sm">
          ยังไม่มีบัญชี?
          <Link href="/th/register" className="ml-1 text-accent font-semibold hover:underline">
            สมัครสมาชิก
          </Link>
        </p>
      </form>
    </div>
  );
}