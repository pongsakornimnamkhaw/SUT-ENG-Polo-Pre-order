import { IBM_Plex_Sans_Thai, Kanit, Playfair_Display } from "next/font/google";
  import { getLocale } from "next-intl/server";
  import "./globals.css";

  const ibmPlexThai = IBM_Plex_Sans_Thai({
    variable: "--font-ibm-plex-thai",
    subsets: ["thai", "latin"],
    weight: ["400", "500", "600"],
  });

  const kanit = Kanit({
    variable: "--font-kanit",
    subsets: ["thai", "latin"],
    weight: ["500", "600"],
  });

  const playfair = Playfair_Display({
    variable: "--font-playfair",
    subsets: ["latin"],
    weight: ["500", "600"],
    style: ["normal", "italic"],
  });

  // หมายเหตุ: Layout นี้ "ไม่ถูกวาดใหม่" ตอนเปลี่ยนหน้าภายในเว็บ (รวมถึงตอนกดสลับภาษา)
  // จึงห้ามใส่ข้อความแปลไว้ที่นี่ — ตัวส่งข้อความแปลและชื่อแท็บย้ายไปอยู่ที่ [locale]/layout.tsx แล้ว
  export default async function RootLayout({ children }: LayoutProps<"/">) {
    // ภาษาตอนเปิดเว็บครั้งแรก (ตอนสลับภาษา HtmlLang ใน [locale]/layout จะอัปเดต lang ให้)
    const locale = await getLocale();
    return (
      <html
        lang={locale}
        className={`${ibmPlexThai.variable} ${kanit.variable} ${playfair.variable} h-full antialiased`}
      >
        <body className="min-h-full flex flex-col font-sans">{children}</body>
      </html>
    );
  }