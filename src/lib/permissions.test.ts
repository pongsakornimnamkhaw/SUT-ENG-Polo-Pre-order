import { describe, expect, it } from "vitest";
import {
  canAccessAdminOverview,
  canAccessAdminPickup,
  canAccessSuperAdmin,
  canExportOrdersExcel,
  canViewAnyOrderSlip,
  getDefaultAdminHome,
  getUserPermissionRole,
  isAdminUser,
  isValidAdminScope,
} from "@/lib/permissions";

describe("permissions", () => {
  const student = { role: "student" as const, adminScope: null, isSuperAdmin: false };
  const financeAdmin = { role: "admin" as const, adminScope: "finance" as const, isSuperAdmin: false };
  const legacyAdmin = { role: "admin" as const, adminScope: null, isSuperAdmin: false };
  const pickupAdmin = { role: "admin" as const, adminScope: "pickup" as const, isSuperAdmin: false };
  const superAdmin = { role: "admin" as const, adminScope: null, isSuperAdmin: true };

  it("isValidAdminScope รับเฉพาะ finance และ pickup", () => {
    expect(isValidAdminScope("finance")).toBe(true);
    expect(isValidAdminScope("pickup")).toBe(true);
    expect(isValidAdminScope("super")).toBe(false);
    expect(isValidAdminScope("")).toBe(false);
  });

  it("getUserPermissionRole แปลงสิทธิ์ได้ครบ 4 ประเภท และรองรับแอดมินเดิม (adminScope = null → finance_admin)", () => {
    expect(getUserPermissionRole(null)).toBe("student");
    expect(getUserPermissionRole(undefined)).toBe("student");
    expect(getUserPermissionRole(student)).toBe("student");
    expect(getUserPermissionRole(financeAdmin)).toBe("finance_admin");
    expect(getUserPermissionRole(legacyAdmin)).toBe("finance_admin");
    expect(getUserPermissionRole(pickupAdmin)).toBe("pickup_admin");
    expect(getUserPermissionRole(superAdmin)).toBe("super_admin");
    // แม้ student จะมี flag แปลก ๆ ก็ต้องได้ student เสมอ
    expect(
      getUserPermissionRole({ role: "student", adminScope: "pickup", isSuperAdmin: true }),
    ).toBe("student");
  });

  it("isAdminUser เป็น true เฉพาะแอดมินขึ้นไปทั้ง 3 ระดับ", () => {
    expect(isAdminUser(null)).toBe(false);
    expect(isAdminUser(student)).toBe(false);
    expect(isAdminUser(financeAdmin)).toBe(true);
    expect(isAdminUser(pickupAdmin)).toBe(true);
    expect(isAdminUser(superAdmin)).toBe(true);
  });

  it("canAccessAdminOverview อนุญาตเฉพาะ Finance Admin และ Super Admin", () => {
    expect(canAccessAdminOverview(student)).toBe(false);
    expect(canAccessAdminOverview(financeAdmin)).toBe(true);
    expect(canAccessAdminOverview(legacyAdmin)).toBe(true);
    expect(canAccessAdminOverview(pickupAdmin)).toBe(false);
    expect(canAccessAdminOverview(superAdmin)).toBe(true);
  });

  it("canAccessAdminPickup อนุญาตเฉพาะ Pickup Admin และ Super Admin", () => {
    expect(canAccessAdminPickup(student)).toBe(false);
    expect(canAccessAdminPickup(financeAdmin)).toBe(false);
    expect(canAccessAdminPickup(pickupAdmin)).toBe(true);
    expect(canAccessAdminPickup(superAdmin)).toBe(true);
  });

  it("canAccessSuperAdmin อนุญาตเฉพาะ Super Admin", () => {
    expect(canAccessSuperAdmin(student)).toBe(false);
    expect(canAccessSuperAdmin(financeAdmin)).toBe(false);
    expect(canAccessSuperAdmin(pickupAdmin)).toBe(false);
    expect(canAccessSuperAdmin(superAdmin)).toBe(true);
  });

  it("canExportOrdersExcel อนุญาตเฉพาะ Finance Admin และ Super Admin (บล็อก Pickup Admin)", () => {
    expect(canExportOrdersExcel(student)).toBe(false);
    expect(canExportOrdersExcel(financeAdmin)).toBe(true);
    expect(canExportOrdersExcel(pickupAdmin)).toBe(false);
    expect(canExportOrdersExcel(superAdmin)).toBe(true);
  });

  it("canViewAnyOrderSlip อนุญาตทั้ง Finance Admin, Pickup Admin และ Super Admin", () => {
    expect(canViewAnyOrderSlip(student)).toBe(false);
    expect(canViewAnyOrderSlip(financeAdmin)).toBe(true);
    expect(canViewAnyOrderSlip(pickupAdmin)).toBe(true);
    expect(canViewAnyOrderSlip(superAdmin)).toBe(true);
  });

  it("getDefaultAdminHome ส่งปลายทางหลังล็อกอินถูกต้องตามบทบาท", () => {
    expect(getDefaultAdminHome(null)).toBe("/");
    expect(getDefaultAdminHome(student)).toBe("/");
    expect(getDefaultAdminHome(financeAdmin)).toBe("/admin");
    expect(getDefaultAdminHome(pickupAdmin)).toBe("/admin/pickup");
    expect(getDefaultAdminHome(superAdmin)).toBe("/admin");
  });
});
