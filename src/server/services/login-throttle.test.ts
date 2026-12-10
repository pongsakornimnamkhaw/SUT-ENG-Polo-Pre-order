import { beforeAll, describe, expect, it } from "vitest";
import type { Database } from "@/server/db";
import {
  clearFailedLogins,
  isLoginLocked,
  LOCKOUT_MINUTES,
  MAX_FAILED_LOGINS,
  recordFailedLogin,
} from "@/server/services/login-throttle";
import { createTestDb } from "../../../test/helpers/test-db";

let db: Database;

beforeAll(async () => {
  db = await createTestDb();
}, 30_000);

describe("login-throttle", () => {
  it(`ผิดครบ ${MAX_FAILED_LOGINS} ครั้ง → ล็อก (ไม่สนตัวพิมพ์เล็ก/ใหญ่และช่องว่าง)`, async () => {
    const now = new Date("2026-11-20T05:00:00Z");
    for (let i = 0; i < MAX_FAILED_LOGINS - 1; i++) await recordFailedLogin(db, "B6512345", now);
    expect(await isLoginLocked(db, "b6512345", now)).toBe(false);

    await recordFailedLogin(db, " b6512345 ", now);
    expect(await isLoginLocked(db, "B6512345", now)).toBe(true);
    // บัญชีอื่นไม่โดนล็อกไปด้วย
    expect(await isLoginLocked(db, "B6609871", now)).toBe(false);
  });

  it(`พ้น ${LOCKOUT_MINUTES} นาทีแล้ว → ปลดล็อกเอง`, async () => {
    const later = new Date(new Date("2026-11-20T05:00:00Z").getTime() + (LOCKOUT_MINUTES + 1) * 60_000);
    expect(await isLoginLocked(db, "B6512345", later)).toBe(false);
  });

  it("ล็อกอินสำเร็จ → ล้างประวัติผิด", async () => {
    const now = new Date("2026-11-21T05:00:00Z");
    for (let i = 0; i < MAX_FAILED_LOGINS; i++) await recordFailedLogin(db, "a@sut.ac.th", now);
    expect(await isLoginLocked(db, "a@sut.ac.th", now)).toBe(true);
    await clearFailedLogins(db, "A@SUT.ac.th");
    expect(await isLoginLocked(db, "a@sut.ac.th", now)).toBe(false);
  });
});
