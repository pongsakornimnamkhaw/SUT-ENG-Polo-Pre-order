import { eq } from "drizzle-orm";
import { beforeAll, describe, expect, it } from "vitest";
import type { Database } from "@/server/db";
import { users } from "@/server/db/schema";
import { verifyPassword } from "@/server/auth/password";
import { syncTeamSuperAdmins } from "@/server/services/team-super-admins";
import { TEAM_SUPER_ADMINS } from "@/server/team-super-admins";
import { createTestDb, seedSampleOrders } from "../../../test/helpers/test-db";

let db: Database;
// รหัสผ่านเริ่มต้นทดสอบ ("initial-pass-1") — ไม่ใช่รหัสของทีม
const HASH =
  "scrypt$J08ppT8upGloiPIKIhyAnw==$ifj3hqSiCOgQOytioOxY0ikOzEtiSlmUTLbl3ZKMwrv5Y91uTFf60jCmLtuehgPbBMJvPD4xeEJ/Yt+mV1BA9g==";

beforeAll(async () => {
  db = await createTestDb();
  await seedSampleOrders(db);
}, 30_000);

describe("syncTeamSuperAdmins", () => {
  it("รายชื่อจริงในโค้ดมีไม่เกิน 3 คน และทุกคนมีข้อความเข้ารหัส (ไม่ใช่รหัสจริง)", () => {
    expect(TEAM_SUPER_ADMINS.length).toBeLessThanOrEqual(3);
    for (const m of TEAM_SUPER_ADMINS) expect(m.passwordHash).toMatch(/^scrypt\$[^$]+\$[^$]+$/);
  });

  it("สร้างบัญชีที่ยังไม่มี (super admin + บังคับเปลี่ยนรหัส) / บัญชีที่มีอยู่แล้วได้สิทธิ์โดยไม่แตะรหัส", async () => {
    const [before] = await db.select({ passwordHash: users.passwordHash }).from(users).where(eq(users.email, "somchai@example.com"));
    const result = await syncTeamSuperAdmins(db, [
      { email: "New.Dev@Example.com", fullName: "Dev ใหม่", passwordHash: HASH },
      { email: "somchai@example.com", fullName: "สมชาย", passwordHash: HASH },
    ]);
    expect(result).toEqual({ created: ["new.dev@example.com"], promoted: ["somchai@example.com"], revoked: 0 });

    const [created] = await db.select().from(users).where(eq(users.email, "new.dev@example.com"));
    expect(created).toMatchObject({ role: "admin", adminScope: null, isSuperAdmin: true, mustChangePassword: true });
    expect(await verifyPassword("initial-pass-1", created.passwordHash!)).toBe(true);

    const [promoted] = await db.select().from(users).where(eq(users.email, "somchai@example.com"));
    expect(promoted).toMatchObject({ role: "admin", adminScope: null, isSuperAdmin: true, mustChangePassword: false });
    expect(promoted.passwordHash).toBe(before.passwordHash);
  });

  it("รันซ้ำ → ไม่สร้างซ้ำ และไม่รีเซ็ตรหัสที่ผู้ใช้เปลี่ยนไปแล้ว", async () => {
    await db.update(users).set({ passwordHash: "changed", mustChangePassword: false }).where(eq(users.email, "new.dev@example.com"));
    const result = await syncTeamSuperAdmins(db, [
      { email: "new.dev@example.com", fullName: "Dev ใหม่", passwordHash: HASH },
      { email: "somchai@example.com", fullName: "สมชาย", passwordHash: HASH },
    ]);
    expect(result).toEqual({ created: [], promoted: [], revoked: 0 });
    const [row] = await db.select().from(users).where(eq(users.email, "new.dev@example.com"));
    expect(row.passwordHash).toBe("changed");
  });

  it("เอาออกจากรายชื่อ → ถอนสิทธิ์ super admin (ยังเป็น Finance Admin)", async () => {
    const result = await syncTeamSuperAdmins(db, [{ email: "new.dev@example.com", fullName: "Dev ใหม่", passwordHash: HASH }]);
    expect(result.revoked).toBe(1);
    const [row] = await db.select().from(users).where(eq(users.email, "somchai@example.com"));
    expect(row).toMatchObject({ role: "admin", adminScope: "finance", isSuperAdmin: false });
  });
});
