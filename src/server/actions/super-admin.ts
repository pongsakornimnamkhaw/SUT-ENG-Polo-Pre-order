// Server Actions ของหน้า super admin (สร้าง/ถอนสิทธิ์แอดมิน, แก้ไขคำสั่งซื้อ)
// ทุกฟังก์ชันเช็ก requireSuperAdmin() ก่อนเสมอ — หน้าเว็บซ่อนปุ่มอย่างเดียวไม่พอ
"use server";

import { revalidatePath } from "next/cache";
import { getDb } from "@/server/db";
import { requireSuperAdmin } from "@/server/auth/session";
import {
  createAdminAccount,
  removeAdminAccess,
  updateAdminScope,
  type CreateAdminError,
  type RemoveAdminResult,
  type UpdateAdminScopeResult,
} from "@/server/services/admin-accounts";
import type { AdminScope } from "@/lib/permissions";
import { editOrder, type EditOrderInput, type EditOrderResult } from "@/server/services/order-edit";
import { setOrderWindow } from "@/server/services/order-window";
import { parseBangkokDateTimeLocal } from "@/lib/order-window";

export type CreateAdminFormState = {
  ok?: boolean;
  error?: CreateAdminError | "failed";
  /** ค่าที่กรอกไว้ ใส่กลับลงฟอร์มเมื่อมีข้อผิดพลาด (ไม่รวมรหัสผ่าน) */
  values?: { fullName: string; email: string; adminScope: string };
};

/** สร้างบัญชีแอดมินใหม่ (ใช้กับ useActionState ในฟอร์ม) */
export async function createAdmin(_prev: CreateAdminFormState, formData: FormData): Promise<CreateAdminFormState> {
  // อยู่นอก try เพราะ requireSuperAdmin() redirect ด้วยการ throw — ถ้าจับไว้ redirect จะไม่ทำงาน
  const actor = await requireSuperAdmin();
  const values = {
    fullName: String(formData.get("fullName") ?? ""),
    email: String(formData.get("email") ?? ""),
    adminScope: String(formData.get("adminScope") ?? "finance"),
  };
  try {
    const db = await getDb();
    const result = await createAdminAccount(db, {
      actor,
      fullName: values.fullName,
      email: values.email,
      adminScope: values.adminScope as AdminScope,
      password: String(formData.get("password") ?? ""),
    });
    if (!result.ok) return { error: result.error, values };
    revalidatePath("/[locale]/admin/super", "page");
    return { ok: true };
  } catch (error) {
    console.error("createAdmin failed", error);
    return { error: "failed", values };
  }
}

/** เปลี่ยนขอบเขตสิทธิ์ของแอดมินทั่วไป (finance ↔ pickup) */
export async function changeAdminScope(
  userId: string,
  adminScope: AdminScope,
): Promise<UpdateAdminScopeResult | { ok: false; error: "failed" }> {
  const actor = await requireSuperAdmin();
  try {
    const db = await getDb();
    const result = await updateAdminScope(db, { actor, userId, adminScope });
    if (result.ok && result.changed) revalidatePath("/[locale]/admin", "layout");
    return result;
  } catch (error) {
    console.error("changeAdminScope failed", error);
    return { ok: false, error: "failed" };
  }
}

/** ถอนสิทธิ์แอดมิน */
export async function removeAdmin(userId: string): Promise<RemoveAdminResult | { ok: false; error: "failed" }> {
  const actor = await requireSuperAdmin();
  try {
    const db = await getDb();
    const result = await removeAdminAccess(db, { actor, userId });
    if (result.ok) revalidatePath("/[locale]/admin/super", "page");
    return result;
  } catch (error) {
    console.error("removeAdmin failed", error);
    return { ok: false, error: "failed" };
  }
}

/** แก้ไขคำสั่งซื้อ */
export async function updateOrderAsSuperAdmin(
  input: Omit<EditOrderInput, "actor">
): Promise<EditOrderResult | { ok: false; error: "failed" }> {
  const actor = await requireSuperAdmin();
  try {
    const db = await getDb();
    const result = await editOrder(db, { ...input, actor });
    if (result.ok && result.changed) revalidatePath("/[locale]/admin", "layout");
    return result;
  } catch (error) {
    console.error("updateOrderAsSuperAdmin failed", error);
    return { ok: false, error: "failed" };
  }
}

export type SetOrderWindowActionResult =
  | { ok: true }
  | { ok: false; error: "invalidDate" | "closeBeforeOpen" | "failed" };

/**
 * ตั้งช่วงเปิดรับจอง: ค่ามาจากช่อง datetime-local ("2026-11-20T09:00" ตามเวลาไทย) ค่าว่าง = ไม่กำหนด
 */
export async function updateOrderWindow(opensAt: string, closesAt: string): Promise<SetOrderWindowActionResult> {
  const actor = await requireSuperAdmin();
  const opens = parseBangkokDateTimeLocal(opensAt);
  const closes = parseBangkokDateTimeLocal(closesAt);
  if (opens === undefined || closes === undefined) return { ok: false, error: "invalidDate" };
  try {
    const db = await getDb();
    const result = await setOrderWindow(db, { actor, opensAt: opens, closesAt: closes });
    // หน้าแรกและหน้าเลือกไซซ์แสดงสถานะการเปิดรับจอง ต้องโหลดใหม่ทั้งหมด
    if (result.ok) revalidatePath("/", "layout");
    return result;
  } catch (error) {
    console.error("updateOrderWindow failed", error);
    return { ok: false, error: "failed" };
  }
}
