// หน้าจัดการสำหรับเจ้าหน้าที่ (Dashbord)
import Footer from "@/components/Footer";
import Header from "@/components/Header";

export default function AdminPage() {
  return (
    <div className="min-h-screen flex flex-col bg-page">
      <main className="flex-1 px-4 py-8 max-w-7xl mx-auto w-full">
        <h1 className="font-heading text-2xl font-semibold text-black">
          หน้าจัดการสำหรับเจ้าหน้าที่
        </h1>
      </main>
      <Footer />
    </div>
  );
}
