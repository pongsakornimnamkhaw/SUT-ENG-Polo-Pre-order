import { desc, eq } from "drizzle-orm";
import { beforeAll, describe, expect, it, vi } from "vitest";
import type { Database } from "@/server/db";
import * as schema from "@/server/db/schema";
import { requireUser } from "@/server/auth/session";
import { updateOrderSlip } from "@/server/actions/slips";
import { changeOrderStatus } from "@/server/services/order-status";
import { createTestDb, findOrder, seedAdmin, seedSampleOrders } from "../../../test/helpers/test-db";

vi.mock("@/server/auth/session", () => ({ requireUser: vi.fn(), requireAdmin: vi.fn() }));

const testDb = vi.hoisted(() => ({ current: undefined as Database | undefined }));
vi.mock("@/server/db", () => ({ getDb: async () => testDb.current, schema }));

describe("updateOrderSlip", () => {
  let kamonId: string;
  let somchaiId: string;
  let adminId: string;

  beforeAll(async () => {
    testDb.current = await createTestDb();
    await seedSampleOrders(testDb.current);
    adminId = await seedAdmin(testDb.current);

    const users = await testDb.current.select().from(schema.users);
    kamonId = users.find((u) => u.studentId === "B6609871")!.id; // เจ้าของ ENG-000002 (pending)
    somchaiId = users.find((u) => u.studentId === "B6512345")!.id; // เจ้าของ ENG-000001 (verified)
  }, 30_000);

  function loginAs(id: string) {
    vi.mocked(requireUser).mockResolvedValue({
      id,
      fullName: "ผู้ใช้ทดสอบ",
      email: "user@example.com",
      studentId: "B6609871",
      role: "student",
      isSuperAdmin: false,
      mustChangePassword: false,
      emailVerified: true,
    });
  }

  function makeForm(overrides: Record<string, string | File> = {}) {
    const form = new FormData();
    form.set("orderNumber", "ENG-000002");
    form.set("transferDate", "2026-11-08");
    form.set("transferTime", "15:20");
    form.set("amount", "700.00");
    form.set("bank", "scb");
    for (const [k, v] of Object.entries(overrides)) {
      form.set(k, v);
    }
    return form;
  }

  it("แก้ไขข้อมูลการโอนตอน pending โดยไม่เปลี่ยนรูป → เพิ่มแถวใหม่ใน slips และคัดลอกไฟล์เดิม", async () => {
    loginAs(kamonId);
    const order = await findOrder(testDb.current!, "ENG-000002"); // pending, เดิมมี 1 สลิป (650 บาท bbl)
    const [oldSlip] = await testDb.current!
      .select()
      .from(schema.slips)
      .where(eq(schema.slips.orderId, order.id))
      .orderBy(desc(schema.slips.createdAt));

    const result = await updateOrderSlip(makeForm());
    expect(result).toEqual({ ok: true });

    const allSlips = await testDb.current!
      .select()
      .from(schema.slips)
      .where(eq(schema.slips.orderId, order.id))
      .orderBy(desc(schema.slips.createdAt), desc(schema.slips.id));

    expect(allSlips).toHaveLength(2);
    expect(allSlips[0].id).not.toBe(oldSlip.id);
    expect(allSlips[0].amount).toBe("700.00");
    expect(allSlips[0].bankCode).toBe("scb");
    expect(allSlips[0].fileName).toBe(oldSlip.fileName);
    expect(Buffer.from(allSlips[0].fileData)).toEqual(Buffer.from(oldSlip.fileData));

    // กันกดอนุมัติชนกัน: ถ้าแอดมินส่ง oldSlip.id มาจะถูกปฏิเสธด้วย slipChanged
    const staleApprove = await changeOrderStatus(testDb.current!, {
      adminId,
      adminName: "เจ้าหน้าที่ทดสอบ",
      orderId: order.id,
      status: "verified",
      expectedSlipId: oldSlip.id,
    });
    expect(staleApprove).toEqual({ ok: false, error: "slipChanged" });
    expect((await findOrder(testDb.current!, "ENG-000002")).status).toBe("pending");
  });

  it("แก้ไขพร้อมแนบไฟล์สลิปใหม่ตอน pending → บันทึกไฟล์ใหม่ลงแถวใหม่", async () => {
    loginAs(kamonId);
    const order = await findOrder(testDb.current!, "ENG-000002");
    // ไฟล์ PNG จริง (ขึ้นต้นด้วยลายเซ็นของ PNG)
    const pngBytes = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 9, 8, 7, 6];
    const newFile = new File([new Uint8Array(pngBytes)], "updated-slip.png", { type: "image/png" });

    const result = await updateOrderSlip(makeForm({ slip: newFile, bank: "kbank" }));
    expect(result).toEqual({ ok: true });

    const [latest] = await testDb.current!
      .select()
      .from(schema.slips)
      .where(eq(schema.slips.orderId, order.id))
      .orderBy(desc(schema.slips.createdAt), desc(schema.slips.id))
      .limit(1);

    expect(latest.fileName).toBe("updated-slip.png");
    expect(latest.bankCode).toBe("kbank");
    expect(Buffer.from(latest.fileData)).toEqual(Buffer.from(pngBytes));
  });

  it("ไฟล์ปลอม (ตั้งชื่อ .png แต่เนื้อไฟล์ไม่ใช่รูป) → invalidFile", async () => {
    loginAs(kamonId);
    const fake = new File([new TextEncoder().encode("<script>alert(1)</script>")], "slip.png", { type: "image/png" });
    const result = await updateOrderSlip(makeForm({ slip: fake }));
    expect(result).toEqual({ ok: false, error: "invalidFile" });
  });

  it("คำสั่งซื้อที่ verified แล้ว → คืน alreadyVerified และไม่แก้ไข", async () => {
    loginAs(somchaiId);
    const result = await updateOrderSlip(makeForm({ orderNumber: "ENG-000001", amount: "350.00" }));
    expect(result).toEqual({ ok: false, error: "alreadyVerified" });
  });

  it("ผู้ใช้คนอื่นที่ไม่ใช่เจ้าของคำสั่งซื้อ → คืน orderNotFound", async () => {
    loginAs(somchaiId);
    const result = await updateOrderSlip(makeForm({ orderNumber: "ENG-000002" }));
    expect(result).toEqual({ ok: false, error: "orderNotFound" });
  });
});
