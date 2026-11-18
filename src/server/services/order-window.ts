// ช่วงเปิดรับจอง (เก็บในตาราง app_settings แถว id = 'main') — super admin ตั้งได้ บันทึกประวัติทุกครั้ง
import "server-only";
import { eq } from "drizzle-orm";
import type { Database } from "@/server/db";
import { appSettings } from "@/server/db/schema";
import { writeAdminLog } from "@/server/services/admin-log";
import type { Actor } from "@/server/services/admin-accounts";
import type { OrderWindow } from "@/lib/order-window";

const SETTINGS_ID = "main";

/** อ่านช่วงเปิดรับจองปัจจุบัน (ยังไม่เคยตั้ง = เปิดตลอด) */
export async function getOrderWindow(db: Database): Promise<OrderWindow> {
  const [row] = await db
    .select({ opensAt: appSettings.orderOpensAt, closesAt: appSettings.orderClosesAt })
    .from(appSettings)
    .where(eq(appSettings.id, SETTINGS_ID))
    .limit(1);
  return {
    opensAt: row?.opensAt ? row.opensAt.toISOString() : null,
    closesAt: row?.closesAt ? row.closesAt.toISOString() : null,
  };
}

export type SetOrderWindowInput = { actor: Actor; opensAt: Date | null; closesAt: Date | null };
export type SetOrderWindowResult = { ok: true } | { ok: false; error: "closeBeforeOpen" };

/** ตั้งช่วงเปิดรับจองใหม่ + บันทึกประวัติ (ไม่เปลี่ยน → ไม่บันทึก) */
export async function setOrderWindow(db: Database, input: SetOrderWindowInput): Promise<SetOrderWindowResult> {
  if (input.opensAt && input.closesAt && input.closesAt.getTime() <= input.opensAt.getTime()) {
    return { ok: false, error: "closeBeforeOpen" };
  }

  return db.transaction(async (tx) => {
    const [current] = await tx
      .select({ opensAt: appSettings.orderOpensAt, closesAt: appSettings.orderClosesAt })
      .from(appSettings)
      .where(eq(appSettings.id, SETTINGS_ID))
      .limit(1)
      .for("update");

    const same = (a: Date | null | undefined, b: Date | null) => (a?.getTime() ?? null) === (b?.getTime() ?? null);
    if (current && same(current.opensAt, input.opensAt) && same(current.closesAt, input.closesAt)) {
      return { ok: true } as const;
    }

    const values = {
      orderOpensAt: input.opensAt,
      orderClosesAt: input.closesAt,
      updatedAt: new Date(),
      updatedBy: input.actor.id,
    };
    await tx
      .insert(appSettings)
      .values({ id: SETTINGS_ID, ...values })
      .onConflictDoUpdate({ target: appSettings.id, set: values });

    await writeAdminLog(tx, {
      adminId: input.actor.id,
      adminName: input.actor.fullName,
      action: "order_window_changed",
      details: {
        opensAt: input.opensAt ? input.opensAt.toISOString() : null,
        closesAt: input.closesAt ? input.closesAt.toISOString() : null,
      },
    });
    return { ok: true } as const;
  });
}
