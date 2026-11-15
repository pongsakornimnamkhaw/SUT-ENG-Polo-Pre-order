import ExcelJS from "exceljs";
import { afterEach, beforeAll, describe, expect, it, vi } from "vitest";
import type { Database } from "@/server/db";
import { createTestDb, seedSampleOrders } from "../../../../../../test/helpers/test-db";

// ให้ route ใช้ฐานข้อมูลเทสต์แทนฐานข้อมูลจริง
const testDb = vi.hoisted(() => ({ current: undefined as Database | undefined }));
vi.mock("@/server/db", () => ({ getDb: async () => testDb.current }));

import { GET } from "./route";

const URL_BASE = "http://localhost/api/admin/orders/export";

beforeAll(async () => {
  testDb.current = await createTestDb();
  await seedSampleOrders(testDb.current);
}, 30_000);

afterEach(() => {
  vi.unstubAllEnvs();
});

async function orderNumbersIn(res: Response): Promise<string[]> {
  const wb = new ExcelJS.Workbook();
  await wb.xlsx.load(await res.arrayBuffer());
  const sheet = wb.getWorksheet("คำสั่งซื้อ")!;
  const numbers: string[] = [];
  sheet.eachRow((row, index) => {
    if (index > 1) numbers.push(String(row.getCell(1).value));
  });
  return numbers;
}

describe("GET /api/admin/orders/export", () => {
  it("ส่งไฟล์ .xlsx ให้ดาวน์โหลด มีทุกคำสั่งซื้อ", async () => {
    const res = await GET(new Request(URL_BASE));
    expect(res.status).toBe(200);
    expect(res.headers.get("Content-Type")).toBe(
      "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
    );
    expect(res.headers.get("Content-Disposition")).toMatch(
      /^attachment; filename="polo-orders-\d{8}-\d{4}\.xlsx"$/
    );
    expect(res.headers.get("Cache-Control")).toBe("no-store");
    expect(await orderNumbersIn(res)).toEqual(["ENG-000001", "ENG-000002", "ENG-000003"]);
  });

  it("?status=verified → เฉพาะที่ตรวจสอบเสร็จสิ้น", async () => {
    const res = await GET(new Request(`${URL_BASE}?status=verified`));
    expect(res.status).toBe(200);
    expect(await orderNumbersIn(res)).toEqual(["ENG-000001"]);
  });

  it("status ไม่ถูกต้อง → 400", async () => {
    const res = await GET(new Request(`${URL_BASE}?status=paid`));
    expect(res.status).toBe(400);
  });

  it("บนเว็บจริง (production) ยังปิดไว้ → 403", async () => {
    vi.stubEnv("NODE_ENV", "production");
    const res = await GET(new Request(URL_BASE));
    expect(res.status).toBe(403);
  });
});
