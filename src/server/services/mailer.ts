// ส่งอีเมลผ่าน SMTP (เช่น Gmail + App Password หรือ SMTP ของมหาลัย)
// ตั้งค่าใน .env.local: SMTP_USER, SMTP_PASS (และ SMTP_HOST / SMTP_PORT / MAIL_FROM ถ้าไม่ใช้ Gmail)
// ยังไม่ตั้ง SMTP_USER หรือ SMTP_PASS = ปิดระบบส่งอีเมล (สมัครสมาชิกได้โดยไม่ต้องยืนยันอีเมล)
import "server-only";
import nodemailer, { type Transporter } from "nodemailer";

export type MailMessage = { to: string; subject: string; text: string; html: string };
/** ตัวส่งอีเมล (แยกเป็นชนิดไว้ เทสต์จะได้ส่งตัวปลอมเข้ามาแทนได้) */
export type SendMail = (message: MailMessage) => Promise<void>;

/** true = ตั้งค่า SMTP ครบ → เปิดระบบยืนยันอีเมลตอนสมัคร */
export function isEmailEnabled(): boolean {
  return Boolean(process.env.SMTP_USER?.trim() && process.env.SMTP_PASS?.trim());
}

const globalForMail = globalThis as unknown as { mailTransport?: Transporter };

function getTransport(): Transporter {
  if (!globalForMail.mailTransport) {
    const port = Number(process.env.SMTP_PORT ?? 465);
    globalForMail.mailTransport = nodemailer.createTransport({
      host: process.env.SMTP_HOST?.trim() || "smtp.gmail.com",
      port,
      secure: port === 465, // 465 = เข้ารหัสตั้งแต่ต้น, 587 = STARTTLS
      auth: {
        user: process.env.SMTP_USER!.trim(),
        // App Password ของ Gmail มักคัดลอกมาพร้อมช่องว่าง (xxxx xxxx xxxx xxxx) — ตัดออกให้
        pass: process.env.SMTP_PASS!.replace(/\s+/g, ""),
      },
    });
  }
  return globalForMail.mailTransport;
}

export const sendMail: SendMail = async (message) => {
  const from = process.env.MAIL_FROM?.trim() || `"ENG Polo · สำนักวิชาวิศวกรรมศาสตร์ มทส." <${process.env.SMTP_USER!.trim()}>`;
  await getTransport().sendMail({ from, ...message });
};
