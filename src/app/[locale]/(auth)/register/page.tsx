// สมัครสมาชิก
import FormField from "@/components/FormField";
import Button from "@/components/Button";

export default function RegisterPage() {
  return (
    <main className="flex flex-1 bg-page">
      <div className="bg-burgundy w-2/5 hidden lg:block">

      </div>
      <div className="flex flex-1 items-center justify-center py-8 px-5">
        <div className="bg-white w-full max-w-[640px] rounded-2xl p-8 shadow">
          <h1 className="font-heading text-3xl font-semibold">
            สมัครสมาชิก
          </h1>
          <p className="mt-1 text-muted text-lg">กรุณากรอกข้อมูลครบถ้วนตามจริง เพื่อใช้ติดต่อขอรับเสื้อ</p>

          <form className="mt-6 flex flex-col gap-4">
            <FormField label="ชื่อ - นามสกุล" type="text" placeholder="สมชาย ใจดี" />
            <div className="grid sm:grid-cols-2 gap-4">
              <FormField label="รหัสนักศึกษา" type="text" placeholder="B69XXXXX" />
              <FormField label="เบอร์โทรศัพท์" type="tel" placeholder="08X-XXX-XXXX" />
            </div>
            <FormField label="อีเมล" type="email" placeholder="name@g.sut.ac.th" />
            <div className="grid sm:grid-cols-2 gap-4">
              <label className="flex flex-col gap-1 text-lg">
                <span className="font-medium">สาขาวิชา</span>
                <select defaultValue="" className="rounded-lg border border-zinc-200 px-3 py-3 text-lg invalid:text-zinc-400" required>
                  <option value="" disabled >เลือกสาขาวิชา</option>
                  <option value="CPE">วิศวกรรมคอมพิวเตอร์</option>
                  <option value="ME">วิศวกรรมเครื่องกล</option>
                </select>
              </label>
              <label className="flex flex-col gap-1 text-lg">
                <span className="font-medium">ชั้นปี</span>
                <select defaultValue="" className="rounded-lg border border-zinc-200 px-3 py-3 text-lg invalid:text-zinc-400" required>
                  <option value="" disabled>เลือกชั้นปี</option>
                  <option value="1">ปี 1</option>
                  <option value="2">ปี 2</option>
                  <option value="3">ปี 3</option>
                  <option value="4">ปี 4</option>
                </select>
              </label>
            </div>
            <div className="grid sm:grid-cols-2 gap-4">
              <FormField label="รหัสผ่าน" type="password" placeholder="อย่างน้อย 8 ตัวอักษร" />
              <FormField label="ยืนยันรหัสผ่าน" type="password" placeholder="พิมพ์รหัสผ่านอีกครั้ง" />
            </div>
            <Button
              fullWidth
              label="สมัครสมาชิก"
              textsize
            />
          </form>
          <p className="text-center mt-4 text-muted text-lg">
            มีบัญชีแล้ว?
            <span className="ml-1 text-burgundy">
              เข้าสู่ระบบ
            </span>
          </p>
        </div>
      </div>
    </main>
  );
}