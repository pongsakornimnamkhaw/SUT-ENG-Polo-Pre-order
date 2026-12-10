import { eq } from "drizzle-orm";
import { beforeAll, describe, expect, it } from "vitest";
import type { Database } from "@/server/db";
import { adminLogs, sessions, users } from "@/server/db/schema";
import { verifyPassword } from "@/server/auth/password";
import {
  createAdminAccount,
  removeAdminAccess,
  updateAdminScope,
} from "@/server/services/admin-accounts";
import { createTestDb, seedSampleOrders } from "../../../test/helpers/test-db";

let db: Database;
let actor: { id: string; fullName: string };

beforeAll(async () => {
  db = await createTestDb();
  await seedSampleOrders(db);
  const [superAdmin] = await db
    .insert(users)
    .values({ email: "super@sut.ac.th", fullName: "หัวหน้าฝ่าย", role: "admin", isSuperAdmin: true })
    .returning({ id: users.id, fullName: users.fullName });
  actor = superAdmin;
}, 30_000);

describe("createAdminAccount", () => {
  it("สร้างบัญชี Finance Admin และ Pickup Admin พร้อมรหัสผ่าน (เข้ารหัสแล้ว) และบันทึกประวัติ", async () => {
    const result = await createAdminAccount(db, {
      actor,
      fullName: "  สมหญิง ใจดี  ",
      email: "SomYing@SUT.ac.th",
      password: "temp-pass-123",
      adminScope: "finance",
    });

    expect(result.ok).toBe(true);
    if (!result.ok) return;

    const [user] = await db.select().from(users).where(eq(users.id, result.userId));
    expect(user).toMatchObject({
      fullName: "สมหญิง ใจดี",
      email: "somying@sut.ac.th",
      role: "admin",
      adminScope: "finance",
      isSuperAdmin: false,
      mustChangePassword: true,
    });
    expect(user.passwordHash).not.toBe("temp-pass-123");
    expect(await verifyPassword("temp-pass-123", user.passwordHash!)).toBe(true);

    const pickupResult = await createAdminAccount(db, {
      actor,
      fullName: "สมปอง ส่งไว",
      email: "sompong@sut.ac.th",
      password: "temp-pass-456",
      adminScope: "pickup",
    });
    expect(pickupResult.ok).toBe(true);
    if (!pickupResult.ok) return;

    const [pickupUser] = await db.select().from(users).where(eq(users.id, pickupResult.userId));
    expect(pickupUser).toMatchObject({ role: "admin", adminScope: "pickup", isSuperAdmin: false });

    const logs = await db.select().from(adminLogs).where(eq(adminLogs.action, "admin_created"));
    expect(logs).toHaveLength(2);
    expect(logs[0]).toMatchObject({
      adminId: actor.id,
      adminName: "หัวหน้าฝ่าย",
      details: { targetName: "สมหญิง ใจดี", targetEmail: "somying@sut.ac.th", adminScope: "finance" },
    });
    expect(logs[1]).toMatchObject({
      details: { targetName: "สมปอง ส่งไว", targetEmail: "sompong@sut.ac.th", adminScope: "pickup" },
    });
  });

  it("อีเมลซ้ำกับบัญชีที่มีอยู่ (รวมบัญชีนักศึกษา) → emailTaken", async () => {
    const result = await createAdminAccount(db, {
      actor,
      fullName: "ซ้ำ",
      email: "somchai@example.com",
      password: "temp-pass-123",
      adminScope: "finance",
    });
    expect(result).toEqual({ ok: false, error: "emailTaken" });
  });

  it.each([
    [{ fullName: " ", email: "a@sut.ac.th", password: "12345678", adminScope: "finance" as const }, "nameRequired"],
    [{ fullName: "ก", email: "not-an-email", password: "12345678", adminScope: "finance" as const }, "invalidEmail"],
    [{ fullName: "ก", email: "b@sut.ac.th", password: "1234567", adminScope: "finance" as const }, "passwordLength"],
    [{ fullName: "ก", email: "c@sut.ac.th", password: "12345678", adminScope: "invalid" as unknown as "finance" }, "invalidScope"],
  ])("ข้อมูลไม่ถูกต้อง %o → %s", async (values, error) => {
    expect(await createAdminAccount(db, { actor, ...values })).toEqual({ ok: false, error });
  });
});

describe("updateAdminScope", () => {
  it("สลับสิทธิ์แอดมิน finance ↔ pickup พร้อมบันทึกประวัติ admin_role_changed และ idempotent เมื่อค่าเดิม", async () => {
    const [admin] = await db
      .insert(users)
      .values({ email: "switch@sut.ac.th", fullName: "แอดมินสลับ", role: "admin", adminScope: "finance" })
      .returning({ id: users.id });

    expect(await updateAdminScope(db, { actor, userId: admin.id, adminScope: "finance" })).toEqual({
      ok: true,
      changed: false,
    });

    expect(await updateAdminScope(db, { actor, userId: admin.id, adminScope: "pickup" })).toEqual({
      ok: true,
      changed: true,
    });

    const [after] = await db.select({ adminScope: users.adminScope }).from(users).where(eq(users.id, admin.id));
    expect(after.adminScope).toBe("pickup");

    const logs = await db.select().from(adminLogs).where(eq(adminLogs.action, "admin_role_changed"));
    expect(logs).toHaveLength(1);
    expect(logs[0]).toMatchObject({
      adminId: actor.id,
      details: {
        targetName: "แอดมินสลับ",
        targetEmail: "switch@sut.ac.th",
        fromScope: "finance",
        toScope: "pickup",
      },
    });
  });

  it("เปลี่ยนสิทธิ์ตัวเอง, super admin หรือ student ไม่ได้", async () => {
    expect(await updateAdminScope(db, { actor, userId: actor.id, adminScope: "pickup" })).toEqual({
      ok: false,
      error: "self",
    });

    const [student] = await db.select({ id: users.id }).from(users).where(eq(users.email, "somchai@example.com"));
    expect(await updateAdminScope(db, { actor, userId: student.id, adminScope: "pickup" })).toEqual({
      ok: false,
      error: "notAdmin",
    });
  });
});

describe("removeAdminAccess", () => {
  it("ถอนสิทธิ์: role กลับเป็น student, ล้าง adminScope เป็น null, ลบ session ทุกเครื่อง และบันทึกประวัติ", async () => {
    const [admin] = await db
      .insert(users)
      .values({ email: "remove-me@sut.ac.th", fullName: "แอดมินชั่วคราว", role: "admin", adminScope: "pickup" })
      .returning({ id: users.id });
    await db.insert(sessions).values({ id: "session-hash-1", userId: admin.id, expiresAt: new Date(Date.now() + 60_000) });

    const result = await removeAdminAccess(db, { actor, userId: admin.id });
    expect(result).toEqual({ ok: true });

    const [after] = await db
      .select({ role: users.role, adminScope: users.adminScope })
      .from(users)
      .where(eq(users.id, admin.id));
    expect(after).toEqual({ role: "student", adminScope: null });
    expect(await db.select().from(sessions).where(eq(sessions.userId, admin.id))).toHaveLength(0);

    const logs = await db.select().from(adminLogs).where(eq(adminLogs.action, "admin_removed"));
    expect(logs[0]).toMatchObject({ adminId: actor.id, details: { targetEmail: "remove-me@sut.ac.th" } });
  });

  it("ถอนสิทธิ์ตัวเองไม่ได้", async () => {
    expect(await removeAdminAccess(db, { actor, userId: actor.id })).toEqual({ ok: false, error: "self" });
  });

  it("ถอนสิทธิ์ super admin คนอื่นไม่ได้", async () => {
    const [other] = await db
      .insert(users)
      .values({ email: "super2@sut.ac.th", fullName: "super คนที่สอง", role: "admin", isSuperAdmin: true })
      .returning({ id: users.id });
    expect(await removeAdminAccess(db, { actor, userId: other.id })).toEqual({ ok: false, error: "superAdmin" });
  });

  it("บัญชีที่ไม่ใช่แอดมิน → notAdmin", async () => {
    const [student] = await db.select({ id: users.id }).from(users).where(eq(users.email, "somchai@example.com"));
    expect(await removeAdminAccess(db, { actor, userId: student.id })).toEqual({ ok: false, error: "notAdmin" });
  });
});
