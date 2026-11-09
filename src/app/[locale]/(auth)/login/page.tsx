import FormField from "@/components/FormField";
import Button from "@/components/Button";

export default function LoginPage() {
  return (
    <main className="flex flex-1 bg-page">
      <div className="bg-burgundy w-9/20 hidden lg:block">

      </div>
      <div className="flex flex-1 items-center justify-center">
        <div className="w-full max-w-md rounded-2xl bg-white p-8 shadow">
          <h1 className="font-heading text-3xl font-semibold text-black">
            เข้าสู่ระบบ
          </h1>
          <p className="mt-1 text-muted">สั่งจองเสื้อโปโลสำนักวิชาวิศวกรรมศาสตร์</p>

          <form className="mt-6 flex flex-col gap-4">
            <FormField label="รหัสนักศึกษาหรืออีเมล" type="text" placeholder="B69XXXXX หรือ name@g.sut.ac.th" />
            <FormField label="รหัสผ่าน" type="password" placeholder="••••••••" />
            <Button
              type="submit"
              variant="Primary"
              label="เข้าสู่ระบบ"
              fullWidth
            />
          </form>
        </div>
      </div>
    </main>
  );
}
