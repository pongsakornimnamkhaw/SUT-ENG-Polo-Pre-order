// โหลดข้อความตามภาษาของแต่ละ request ของ next-intl
import { getRequestConfig } from "next-intl/server";
import { hasLocale } from "next-intl";
import { routing } from "./routing";

export default getRequestConfig(async ({ requestLocale }) => {
  // ภาษามาจาก URL (/th/... หรือ /en/...) ถ้าไม่รู้จักให้ใช้ภาษาเริ่มต้น
  const requested = await requestLocale;
  const locale = hasLocale(routing.locales, requested) ? requested : routing.defaultLocale;

  return {
    locale,
    // ข้อความทั้งหมดของภาษานั้นอยู่ในโฟลเดอร์ messages/
    messages: (await import(`../../messages/${locale}.json`)).default,
  };
});
