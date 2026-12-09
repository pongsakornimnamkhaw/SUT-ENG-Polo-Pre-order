import { eq } from "drizzle-orm";
import { beforeAll, describe, expect, it, vi } from "vitest";
import type { Database } from "@/server/db";
import * as schema from "@/server/db/schema";
import { requireAdmin, requireUser } from "@/server/auth/session";
import { getAllOrdersForAdmin, getMyOrders } from "@/server/queries/orders";
import { changeOrderStatus } from "@/server/services/order-status";
import { createTestDb, findOrder, seedAdmin, seedSampleOrders } from "../../../test/helpers/test-db";

vi.mock("@/server/auth/session", () => ({ requireUser: vi.fn(), requireAdmin: vi.fn() }));

const testDb = vi.hoisted(() => ({ current: undefined as Database | undefined }));
vi.mock("@/server/db", () => ({ getDb: async () => testDb.current, schema }));

describe("getMyOrders", () => {
  let somchaiId: string;
  let adminId: string;

  beforeAll(async () => {
    testDb.current = await createTestDb();
    await seedSampleOrders(testDb.current);
    adminId = await seedAdmin(testDb.current);
    const [somchai] = await testDb.current
      .select({ id: schema.users.id })
      .from(schema.users)
      .where(eq(schema.users.studentId, "B6512345"))
      .limit(1);
    somchaiId = somchai.id;
  }, 30_000);

  it("คืน rejectionReason สำหรับคำสั่งซื้อที่แอดมินปฏิเสธ และคืน null สำหรับสถานะอื่น", async () => {
    const order = await findOrder(testDb.current!, "ENG-000001");
    await changeOrderStatus(testDb.current!, {
      adminId,
      adminName: "เจ้าหน้าที่ทดสอบ",
      orderId: order.id,
      status: "rejected",
      rejectionReason: "สลิปไม่ชัด กรุณาอัปโหลดใหม่",
    });

    vi.mocked(requireUser).mockResolvedValue({
      id: somchaiId,
      fullName: "สมชาย ใจดี",
      email: "somchai@example.com",
      studentId: "B6512345",
      role: "student",
      adminScope: null,
      isSuperAdmin: false,
      mustChangePassword: false,
      emailVerified: true,
    });

    const myOrders = await getMyOrders();
    const rejectedOrder = myOrders.find((o) => o.orderNumber === "ENG-000001");
    const olderRejected = myOrders.find((o) => o.orderNumber === "ENG-000003");

    expect(rejectedOrder?.statusCode).toBe("rejected");
    expect(rejectedOrder?.rejectionReason).toBe("สลิปไม่ชัด กรุณาอัปโหลดใหม่");
    expect(olderRejected?.rejectionReason).toBeNull();
  });

  it("getAllOrdersForAdmin คืนข้อมูลผู้สั่งและ history (ทั้งสลิปเก่า-ใหม่ และ admin_logs)", async () => {
    vi.mocked(requireAdmin).mockResolvedValue({
      id: adminId,
      fullName: "เจ้าหน้าที่ทดสอบ",
      email: "staff@example.com",
      studentId: null,
      role: "admin",
      adminScope: "finance",
      isSuperAdmin: false,
      mustChangePassword: false,
      emailVerified: true,
    });

    const rows = await getAllOrdersForAdmin();
    // ENG-000001 มี 2 สลิปจาก seedSampleOrders + 1 admin_log จาก test ด้านบน
    const order1 = rows.find((r) => r.orderNumber === "ENG-000001");
    expect(order1).toBeDefined();
    expect(order1?.studentName).toBe("สมชาย ใจดี");
    expect(order1?.studentId).toBe("B6512345");
    expect(order1?.studentEmail).toBe("somchai@example.com");

    const slipItems = order1?.history?.filter((h) => h.kind === "slip") ?? [];
    const adminItems = order1?.history?.filter((h) => h.kind === "admin") ?? [];
    expect(slipItems).toHaveLength(2);
    expect(slipItems[0].isLatest).toBe(true);
    expect(slipItems[1].isLatest).toBe(false);
    expect(adminItems).toHaveLength(1);
    expect(adminItems[0]).toMatchObject({
      kind: "admin",
      adminName: "เจ้าหน้าที่ทดสอบ",
      action: "order_status_changed",
      fromStatus: "verified",
      toStatus: "rejected",
    });
  });

  it("getAllOrdersForAdmin คืน studentId = 'บุคคลภายนอก' และ isExternal = true สำหรับผู้ใช้ที่ไม่มีรหัสนักศึกษา", async () => {
    const [guest] = await testDb.current!
      .insert(schema.users)
      .values({
        fullName: "สมปอง บุคคลภายนอก",
        studentId: null,
        email: "guest-query@gmail.com",
        emailVerifiedAt: new Date(),
      })
      .returning({ id: schema.users.id });

    await testDb.current!.insert(schema.orders).values({
      orderNumber: "ENG-EXT-001",
      userId: guest.id,
      size: "L",
      quantity: 1,
      unitPrice: 300,
      totalAmount: 300,
    });

    vi.mocked(requireAdmin).mockResolvedValue({
      id: adminId,
      fullName: "เจ้าหน้าที่ทดสอบ",
      email: "staff@example.com",
      studentId: null,
      role: "admin",
      adminScope: "finance",
      isSuperAdmin: false,
      mustChangePassword: false,
      emailVerified: true,
    });

    const rows = await getAllOrdersForAdmin();
    const guestOrder = rows.find((r) => r.orderNumber === "ENG-EXT-001");
    expect(guestOrder).toBeDefined();
    expect(guestOrder?.studentId).toBe("บุคคลภายนอก");
    expect(guestOrder?.isExternal).toBe(true);
    expect(guestOrder?.studentEmail).toBe("guest-query@gmail.com");

    const studentOrder = rows.find((r) => r.orderNumber === "ENG-000001");
    expect(studentOrder?.isExternal).toBe(false);
  });
});
