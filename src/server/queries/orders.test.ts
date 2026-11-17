import { eq } from "drizzle-orm";
import { beforeAll, describe, expect, it, vi } from "vitest";
import type { Database } from "@/server/db";
import * as schema from "@/server/db/schema";
import { requireUser } from "@/server/auth/session";
import { getMyOrders } from "@/server/queries/orders";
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
    });

    const myOrders = await getMyOrders();
    const rejectedOrder = myOrders.find((o) => o.orderNumber === "ENG-000001");
    const olderRejected = myOrders.find((o) => o.orderNumber === "ENG-000003");

    expect(rejectedOrder?.statusCode).toBe("rejected");
    expect(rejectedOrder?.rejectionReason).toBe("สลิปไม่ชัด กรุณาอัปโหลดใหม่");
    expect(olderRejected?.rejectionReason).toBeNull();
  });
});
