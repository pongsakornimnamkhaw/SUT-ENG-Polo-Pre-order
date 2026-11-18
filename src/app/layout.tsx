import { Bai_Jamjuree, IBM_Plex_Sans_Thai } from "next/font/google";
  import { getLocale } from "next-intl/server";
  import "./globals.css";

  const ibmPlexThai = IBM_Plex_Sans_Thai({
    variable: "--font-ibm-plex-thai",
    subsets: ["thai", "latin"],
    weight: ["400", "500", "600"],
  });

  // ฟอนต์หัวข้อ: Bai Jamjuree — ตัวเหลี่ยม เส้นตรง ให้ความรู้สึกงานวิศวกรรม (มีทั้งไทยและอังกฤษ)
  const baiJamjuree = Bai_Jamjuree({
    variable: "--font-bai-jamjuree",
    subsets: ["thai", "latin"],
    weight: ["500", "600", "700"],
  });

  // หมายเหตุ: Layout นี้ "ไม่ถูกวาดใหม่" ตอนเปลี่ยนหน้าภายในเว็บ (รวมถึงตอนกดสลับภาษา)
  // จึงห้ามใส่ข้อความแปลไว้ที่นี่ — ตัวส่งข้อความแปลและชื่อแท็บย้ายไปอยู่ที่ [locale]/layout.tsx แล้ว
  export default async function RootLayout({ children }: LayoutProps<"/">) {
    // ภาษาตอนเปิดเว็บครั้งแรก (ตอนสลับภาษา HtmlLang ใน [locale]/layout จะอัปเดต lang ให้)
    const locale = await getLocale();
    return (
      <html
        lang={locale}
        className={`${ibmPlexThai.variable} ${baiJamjuree.variable} h-full antialiased`}
      >
        <body className="min-h-full flex flex-col font-sans">{children}</body>
      </html>
    );
  }