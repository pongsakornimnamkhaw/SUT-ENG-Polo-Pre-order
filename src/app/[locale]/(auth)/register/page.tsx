// สมัครสมาชิก
import FormField from "@/components/FormField";

export default function RegisterPage() {
  return(
    <main className="flex flex-1 justify-center items-center bg-page px-4 py-10" >
      <div className="bg-white w-full max-w-xl rounded-2xl p-8 shadow">
        <h1 className="font-heading text-2xl font-semibold">
          สมัครสมาชิก
        </h1>
        <p className="mt-1 text-muted">กรุณากรอกข้อมูลครบถ้วนตามจริง เพื่อใช้ติดต่อขอรับเสื้อ</p>
        
        <form className="mt-6 flex flex-col gap-4">
          <FormField label="ชื่อ - นามสกุล" type="text"/>
          <div className="grid sm:grid-cols-2 gap-4">
            <FormField label="รหัสนักศึกษา" type="text"/>
            <FormField label="เบอร์โทรศัพท์" type="tel"/>
          </div>
          <FormField label="อีเมล" type="email"/>
          <div className="grid sm:grid-cols-2 gap-4">
            <FormField label="สาขาวิชา" type="text"/>
            <FormField label="ชั้นปี" type="text"/>
          </div>
          <div className="grid sm:grid-cols-2 gap-4">
            <FormField label="รหัสผ่าน" type="password"/>
            <FormField label="ยืนยันรหัสผ่าน" type="password"/>
          </div>
          <button
            type="button" 
            className="rounded-lg bg-burgundy px-4 py-2 font-medium text-white hover:opacity-90 transition cursor-pointer"
          >
            สมัครสมาชิก
          </button>
        </form>
        <p className="text-center mt-4 text-muted text-sm">
          มีบัญชีแล้ว? 
          <span className="ml-1 text-burgundy">
            เข้าสู่ระบบ
          </span>
        </p>
      </div>
    </main>
  ); 
}