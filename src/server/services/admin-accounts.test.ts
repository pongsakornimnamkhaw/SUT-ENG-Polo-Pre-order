import { eq } from "drizzle-orm";
import { beforeAll, describe, expect, it } from "vitest";
import type { Database } from "@/server/db";
import { adminLogs, sessions, users } from "@/server/db/schema";
import { verifyPassword } from "@/server/auth/password";
import { createAdminAccount, removeAdminAccess } from "@/server/services/admin-accounts";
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
  it("สร้างบัญชีแอดมินพร้อมรหัสผ่าน (เข้ารหัสแล้ว) และบันทึกประวัติ", async () => {
    const result = await createAdminAccount(db, {
      actor,
      fullName: "  สมหญิง ใจดี  ",
      email: "SomYing@SUT.ac.th",
      password: "temp-pass-123",
    });

    expect(result.ok).toBe(true);
    if (!result.ok) return;

    const [user] = await db.select().from(users).where(eq(users.id, result.userId));
    expect(user).toMatchObject({ fullName: "สมหญิง ใจดี", email: "somying@sut.ac.th", role: "admin", isSuperAdmin: false, mustChangePassword: true });
    expect(user.passwordHash).not.toBe("temp-pass-123");
    expect(await verifyPassword("temp-pass-123", user.passwordHash!)).toBe(true);

    const logs = await db.select().from(adminLogs).where(eq(adminLogs.action, "admin_created"));
    expect(logs).toHaveLength(1);
    expect(logs[0]).toMatchObject({
      adminId: actor.id,
      adminName: "หัวหน้าฝ่าย",
      details: { targetName: "สมหญิง ใจดี", targetEmail: "somying@sut.ac.th" },
    });
  });

  it("อีเมลซ้ำกับบัญชีที่มีอยู่ (รวมบัญชีนักศึกษา) → emailTaken", async () => {
    const result = await createAdminAccount(db, {
      actor,
      fullName: "ซ้ำ",
      email: "somchai@example.com",
      password: "temp-pass-123",
    });
    expect(result).toEqual({ ok: false, error: "emailTaken" });
  });

  it.each([
    [{ fullName: " ", email: "a@sut.ac.th", password: "12345678" }, "nameRequired"],
    [{ fullName: "ก", email: "not-an-email", password: "12345678" }, "invalidEmail"],
    [{ fullName: "ก", email: "b@sut.ac.th", password: "1234567" }, "passwordLength"],
  ])("ข้อมูลไม่ถูกต้อง %o → %s", async (values, error) => {
    expect(await createAdminAccount(db, { actor, ...values })).toEqual({ ok: false, error });
  });
});

describe("removeAdminAccess", () => {
  it("ถอนสิทธิ์: role กลับเป็น student, ลบ session ทุกเครื่อง และบันทึกประวัติ", async () => {
    const [admin] = await db
      .insert(users)
      .values({ email: "remove-me@sut.ac.th", fullName: "แอดมินชั่วคราว", role: "admin" })
      .returning({ id: users.id });
    await db.insert(sessions).values({ id: "session-hash-1", userId: admin.id, expiresAt: new Date(Date.now() + 60_000) });

    const result = await removeAdminAccess(db, { actor, userId: admin.id });
    expect(result).toEqual({ ok: true });

    const [after] = await db.select({ role: users.role }).from(users).where(eq(users.id, admin.id));
    expect(after.role).toBe("student");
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
