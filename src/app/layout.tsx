import type { Metadata } from "next";
  import { IBM_Plex_Sans_Thai, Kanit } from "next/font/google";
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

  export const metadata: Metadata = {
    title: "สั่งจองเสื้อโปโล สำนักวิชาวิศวกรรมศาสตร์ มทส.",
    description: "เว็บไซต์สั่งจองเสื้อโปโล สำนักวิชาวิศวกรรมศาสตร์ มหาวิทยาลัยเทคโนโลยีสุรนารี",
  };

  export default function RootLayout({ children }: LayoutProps<"/">) {
    return (
      <html
        lang="th"
        className={`${ibmPlexThai.variable} ${kanit.variable} h-full antialiased`}
      >
        <body className="min-h-full flex flex-col font-sans">{children}</body>
      </html>
    );
  }