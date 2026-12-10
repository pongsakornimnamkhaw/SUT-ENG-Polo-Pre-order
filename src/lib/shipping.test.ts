import { describe, expect, it } from "vitest";
import {
  formatFullShippingAddress,
  MAX_RECIPIENT_NAME_LENGTH,
  MAX_SHIPPING_ADDRESS_LENGTH,
  validateShippingFields,
} from "@/lib/shipping";

describe("validateShippingFields", () => {
  const valid = {
    recipientName: " สมชาย ใจดี ",
    recipientPhone: "081-234-5678",
    shippingAddress: " 111 ถ.มหาวิทยาลัย ต.สุรนารี อ.เมือง จ.นครราชสีมา ",
    shippingPostalCode: " 30000 ",
  };

  it("ผ่านเมื่อข้อมูลถูกต้อง พร้อมตัดช่องว่างและขีดเบอร์โทร", () => {
    const result = validateShippingFields(valid);
    expect(result).toEqual({
      ok: true,
      data: {
        recipientName: "สมชาย ใจดี",
        recipientPhone: "0812345678",
        shippingAddress: "111 ถ.มหาวิทยาลัย ต.สุรนารี อ.เมือง จ.นครราชสีมา",
        shippingPostalCode: "30000",
      },
    });
  });

  it("รองรับเบอร์โทร 9 หลักขึ้นต้นด้วย 0 (เช่น เบอร์บ้าน)", () => {
    const result = validateShippingFields({ ...valid, recipientPhone: "044-223735" });
    expect(result.ok).toBe(true);
    if (result.ok) expect(result.data.recipientPhone).toBe("044223735");
  });

  it("ไม่ผ่านเมื่อชื่อผู้รับว่างหรือยาวเกินกำหนด", () => {
    const empty = validateShippingFields({ ...valid, recipientName: "   " });
    expect(empty).toEqual({ ok: false, fieldErrors: { recipientName: true } });

    const tooLong = validateShippingFields({
      ...valid,
      recipientName: "ก".repeat(MAX_RECIPIENT_NAME_LENGTH + 1),
    });
    expect(tooLong).toEqual({ ok: false, fieldErrors: { recipientName: true } });
  });

  it("ไม่ผ่านเมื่อเบอร์โทรผิดรูปแบบ", () => {
    for (const phone of ["", "1234567890", "08123456", "08123456789", "08123abcde"]) {
      expect(validateShippingFields({ ...valid, recipientPhone: phone })).toEqual({
        ok: false,
        fieldErrors: { recipientPhone: true },
      });
    }
  });

  it("ไม่ผ่านเมื่อที่อยู่สั้นเกินไปหรือยาวเกินกำหนด", () => {
    expect(validateShippingFields({ ...valid, shippingAddress: "1234" })).toEqual({
      ok: false,
      fieldErrors: { shippingAddress: true },
    });
    expect(
      validateShippingFields({
        ...valid,
        shippingAddress: "ข".repeat(MAX_SHIPPING_ADDRESS_LENGTH + 1),
      }),
    ).toEqual({
      ok: false,
      fieldErrors: { shippingAddress: true },
    });
  });

  it("ไม่ผ่านเมื่อรหัสไปรษณีย์ไม่ใช่ตัวเลข 5 หลัก", () => {
    for (const postal of ["", "3000", "300001", "3000A"]) {
      expect(validateShippingFields({ ...valid, shippingPostalCode: postal })).toEqual({
        ok: false,
        fieldErrors: { shippingPostalCode: true },
      });
    }
  });

  it("คืน fieldErrors ทุกช่องที่ผิดพร้อมกัน", () => {
    expect(
      validateShippingFields({
        recipientName: "",
        recipientPhone: "123",
        shippingAddress: "สั้น",
        shippingPostalCode: "99",
      }),
    ).toEqual({
      ok: false,
      fieldErrors: {
        recipientName: true,
        recipientPhone: true,
        shippingAddress: true,
        shippingPostalCode: true,
      },
    });
  });
});

describe("formatFullShippingAddress", () => {
  it("รวมข้อมูลผู้รับและที่อยู่เป็นข้อความพร้อมคัดลอก", () => {
    expect(
      formatFullShippingAddress({
        recipientName: "สมชาย ใจดี",
        recipientPhone: "0812345678",
        shippingAddress: "111 ถ.มหาวิทยาลัย",
        shippingPostalCode: "30000",
      }),
    ).toBe("สมชาย ใจดี · 0812345678\n111 ถ.มหาวิทยาลัย 30000");
  });

  it("รองรับกรณีส่งเฉพาะที่อยู่และรหัสไปรษณีย์", () => {
    expect(
      formatFullShippingAddress({
        shippingAddress: "111 ถ.มหาวิทยาลัย",
        shippingPostalCode: "30000",
      }),
    ).toBe("111 ถ.มหาวิทยาลัย 30000");
  });
});
