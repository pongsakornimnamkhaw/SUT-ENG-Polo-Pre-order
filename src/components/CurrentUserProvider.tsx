"use client";

// ส่งข้อมูล "ผู้ใช้ที่ล็อกอินอยู่" ให้ Client Component ทุกตัว (เช่น Header) อ่านได้ด้วย useCurrentUser()
// ข้อมูลมาจาก getCurrentUser() ที่ [locale]/layout.tsx อ่านจาก cookie บนเซิร์ฟเวอร์
import { createContext, useContext } from "react";
import type { AdminScope } from "@/lib/permissions";

export type CurrentUserInfo = {
  fullName: string;
  email: string;
  studentId: string | null;
  phone?: string | null;
  role: "student" | "admin";
  adminScope: AdminScope | null;
  isSuperAdmin: boolean;
  /** true เมื่อระบบเปิด OTP และผู้ใช้คนนี้ยังไม่ได้ยืนยันอีเมล */
  needsEmailVerification?: boolean;
} | null;

const CurrentUserContext = createContext<CurrentUserInfo>(null);

export function CurrentUserProvider({ user, children }: { user: CurrentUserInfo; children: React.ReactNode }) {
  return <CurrentUserContext.Provider value={user}>{children}</CurrentUserContext.Provider>;
}

/** ผู้ใช้ที่ล็อกอินอยู่ หรือ null ถ้ายังไม่ล็อกอิน */
export function useCurrentUser() {
  return useContext(CurrentUserContext);
}
