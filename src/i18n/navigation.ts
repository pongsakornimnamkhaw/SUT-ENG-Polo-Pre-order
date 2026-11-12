// Link / useRouter / usePathname ที่รู้จักภาษา
// ใช้ตัวนี้แทน next/link และ next/navigation แล้วเขียน path โดยไม่ต้องใส่ /th หรือ /en
// เช่น <Link href="/orders"> จะกลายเป็น /th/orders หรือ /en/orders ตามภาษาปัจจุบันให้เอง
import { createNavigation } from "next-intl/navigation";
import { routing } from "./routing";

export const { Link, redirect, usePathname, useRouter, getPathname } = createNavigation(routing);
