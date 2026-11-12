import { redirect } from "next/navigation";

// เข้าเว็บที่ "/" เฉยๆ ให้พาไปหน้าแรกภาษาไทย
export default function RootPage() {
  redirect("/th");
}
