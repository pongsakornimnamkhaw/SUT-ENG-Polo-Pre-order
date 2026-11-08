// หน้าแรก / Home
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import Button from "@/components/Button";

export default function HomePage() {
  return ( 
    <div className="flex min-h-screen flex-col bg-page">
      <Header />
      <main className="flex-1 px-4 py-8 max-w-7xl mx-auto w-full">
        <h1 className="font-heading text-2xl font-semibold text-black">
          หน้าแรก / สั่งจอง
          
        </h1>
      </main>
      <Footer />
    </div>
  );
}
