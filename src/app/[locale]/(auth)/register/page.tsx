// สมัครสมาชิก
import FormField from "@/components/FormField";
import Button from "@/components/Button";
import SelectField from "@/components/SelectField";
import Checkbox from "@/components/Checkbox";
import Link from "next/link";

const majors = [
  { value: "CPE", label: "วิศวกรรมคอมพิวเตอร์" },
  { value: "ME", label: "วิศวกรรมเครื่องกล" },
];

const years = [
  { value: "1", label: "ปี 1" },
  { value: "2", label: "ปี 2" },
  { value: "3", label: "ปี 3" },
  { value: "4", label: "ปี 4" },
];

export default function RegisterPage() {
  return (
    <div className="bg-white w-full max-w-[560px] rounded-2xl p-6 shadow">
      <h1 className="font-heading text-2xl font-semibold">
        สมัครสมาชิก
      </h1>
      <p className="mt-2 text-muted">กรุณากรอกข้อมูลครบถ้วนตามจริง เพื่อใช้ติดต่อขอรับเสื้อ</p>

      <form className="mt-4 flex flex-col gap-3">
        <FormField label="ชื่อ - นามสกุล" type="text" placeholder="สมชาย ใจดี" />
        <div className="grid sm:grid-cols-2 gap-4">
          <FormField label="รหัสนักศึกษา" type="text" placeholder="B69XXXXX" />
          <FormField label="เบอร์โทรศัพท์" type="tel" placeholder="08X-XXX-XXXX" />
        </div>
        <FormField label="อีเมล" type="email" placeholder="name@g.sut.ac.th" />
        <div className="grid sm:grid-cols-2 gap-4">
          <SelectField label="สาขาวิชา" placeholder="เลือกสาขาวิชา" options={majors} />
          <SelectField label="ชั้นปี" placeholder="เลือกชั้นปี" options={years} />
        </div>
        <div className="grid sm:grid-cols-2 gap-4">
          <FormField label="รหัสผ่าน" type="password" placeholder="อย่างน้อย 8 ตัวอักษร" />
          <FormField label="ยืนยันรหัสผ่าน" type="password" placeholder="พิมพ์รหัสผ่านอีกครั้ง" />
        </div>
        <div className="flex items-center text-sm py-1">
          <Checkbox label="ยอมรับให้ใช้ข้อมูลนี้เพื่อการจัดส่งและติดต่อเรื่องคำสั่งซื้อเท่านั้น" required/>
        </div>
        <Button
          fullWidth
          label="สมัครสมาชิก"
          type="submit"
        />
      </form>
      <p className="text-center mt-4 text-secondary text-sm">
        มีบัญชีแล้ว?
        <Link href="/th/login" className="ml-1 text-accent font-semibold hover:underline">
          เข้าสู่ระบบ
        </Link>
      </p>
    </div>
  );
}