import { redirect } from "next/navigation";

// เข้าเว็บที่ "/" เฉยๆ ให้พาไปหน้า Login ก่อน
export default function RootPage() {
  redirect("/th/login");
}
