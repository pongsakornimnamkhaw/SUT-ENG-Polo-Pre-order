import FormField from "@/components/FormField";

export default function LoginPage() {
    return (
      <main className="flex flex-1 items-center justify-center bg-page px-4 py-10">
        <div className="w-full max-w-md rounded-2xl bg-white p-8 shadow">
          <h1 className="font-heading text-2xl font-semibold text-black">
            เข้าสู่ระบบ
          </h1>
          <p className="mt-1 text-muted">สั่งจองเสื้อโปโลสำนักวิชาวิศวกรรมศาสตร์</p>

          <form className="mt-6 flex flex-col gap-4">
            <FormField label="รหัสนักศึกษาหรืออีเมล" type="text"/>
            <FormField label="รหัสผ่าน" type="password"/>
            <button
              type="button"
              className="rounded-lg bg-burgundy px-4 py-2 font-medium text-white hover:opacity-90 transition cursor-pointer"
            >
              เข้าสู่ระบบ
            </button>
          </form>
        </div>
      </main>
    );
  }