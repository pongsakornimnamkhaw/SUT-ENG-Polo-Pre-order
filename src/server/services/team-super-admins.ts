// สร้าง/อัปเดตบัญชี super admin ของทีมตามรายชื่อใน src/server/team-super-admins.ts (เรียกตอนเว็บเชื่อมฐานข้อมูลครั้งแรก)
import "server-only";
import { and, eq, notInArray, sql } from "drizzle-orm";
import type { Database } from "@/server/db";
import { users } from "@/server/db/schema";
import { MAX_TEAM_SUPER_ADMINS, type TeamSuperAdmin } from "@/server/team-super-admins";

export type SyncResult = { created: string[]; promoted: string[]; revoked: number };

export async function syncTeamSuperAdmins(db: Database, team: TeamSuperAdmin[]): Promise<SyncResult> {
  if (team.length > MAX_TEAM_SUPER_ADMINS) {
    console.warn(`[team-super-admins] มี ${team.length} คน เกินกำหนด ${MAX_TEAM_SUPER_ADMINS} คน — ใช้แค่ ${MAX_TEAM_SUPER_ADMINS} คนแรก`);
  }
  const members = team.slice(0, MAX_TEAM_SUPER_ADMINS).map((m) => ({ ...m, email: m.email.trim().toLowerCase() }));
  const result: SyncResult = { created: [], promoted: [], revoked: 0 };

  await db.transaction(async (tx) => {
    for (const member of members) {
      const [existing] = await tx
        .select({ id: users.id, role: users.role, isSuperAdmin: users.isSuperAdmin })
        .from(users)
        .where(eq(users.email, member.email))
        .limit(1);

      if (!existing) {
        // บัญชีใหม่: รหัสเริ่มต้นจากรายชื่อ + บังคับเปลี่ยนรหัสตอนล็อกอินครั้งแรก (รหัสใหม่จะไม่อยู่ในโค้ด)
        await tx.insert(users).values({
          email: member.email,
          fullName: member.fullName,
          passwordHash: member.passwordHash,
          role: "admin",
          adminScope: null,
          isSuperAdmin: true,
          mustChangePassword: true,
          emailVerifiedAt: new Date(), // บัญชีทีมไม่ต้องยืนยันอีเมลด้วย OTP
        });
        result.created.push(member.email);
      } else if (existing.role !== "admin" || !existing.isSuperAdmin) {
        // มีบัญชีอยู่แล้ว (เช่น สมัครเองไว้ก่อน) → ให้สิทธิ์ super admin โดยไม่แตะรหัสผ่าน
        await tx
          .update(users)
          .set({
            role: "admin",
            adminScope: null,
            isSuperAdmin: true,
            emailVerifiedAt: sql`coalesce(${users.emailVerifiedAt}, now())`,
          })
          .where(eq(users.id, existing.id));
        result.promoted.push(member.email);
      }
    }

    // super admin ที่ไม่อยู่ในรายชื่อ → ถอนสิทธิ์ super admin (รายชื่อในโค้ดเป็นตัวกำหนด)
    const emails = members.map((m) => m.email);
    const revoked = await tx
      .update(users)
      .set({
        isSuperAdmin: false,
        adminScope: sql`coalesce(${users.adminScope}, 'finance')`,
      })
      .where(
        emails.length
          ? and(eq(users.isSuperAdmin, true), notInArray(users.email, emails))
          : eq(users.isSuperAdmin, true)
      )
      .returning({ id: users.id });
    result.revoked = revoked.length;
  });

  return result;
}
