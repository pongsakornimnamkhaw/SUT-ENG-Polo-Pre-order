import FormField from "@/components/FormField";
import Button from "@/components/Button";

export default function LoginPage() {
  return (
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
  );
}