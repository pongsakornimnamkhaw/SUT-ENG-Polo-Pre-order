# คู่มือติดตั้งระบบ (สำหรับผู้ดูแลเซิร์ฟเวอร์)

เว็บไซต์สั่งจองเสื้อโปโล สำนักวิชาวิศวกรรมศาสตร์ มทส. เป็นแอป **Next.js** โปรแกรมเดียว (หน้าเว็บ + ฝั่งเซิร์ฟเวอร์) ใช้ฐานข้อมูล **PostgreSQL**
ไฟล์สลิปเก็บอยู่ในฐานข้อมูลด้วย จึงสำรองข้อมูลจากฐานข้อมูลที่เดียวได้ครบ ไม่มีโฟลเดอร์อัปโหลดแยก

---

## 1. สิ่งที่ต้องมี

| รายการ | เวอร์ชัน | หมายเหตุ |
|---|---|---|
| Node.js | 20.9 ขึ้นไป (แนะนำ LTS ล่าสุด) | ต้องมี `npm` |
| PostgreSQL | 13 ขึ้นไป | ใช้ `gen_random_uuid()` ที่มีมาในตัวตั้งแต่เวอร์ชัน 13 |
| HTTPS | — | จำเป็น: cookie ล็อกอินตั้งค่าให้ส่งผ่าน HTTPS เท่านั้น |
| พื้นที่ฐานข้อมูล | ประมาณ 1–2 GB ต่อนักศึกษา 1,000 คน | สลิปไฟล์ละไม่เกิน 5 MB |

---

## 2. เตรียมฐานข้อมูล

```sql
-- รันด้วยบัญชีผู้ดูแล PostgreSQL (เช่น postgres)
CREATE USER polo_app WITH PASSWORD 'ตั้งรหัสผ่านที่ปลอดภัย';
CREATE DATABASE polo_preorder OWNER polo_app;
```

แอปต้องใช้สิทธิ์สร้างตาราง/ชนิดข้อมูลในฐานข้อมูลนี้ตอนรัน migration (เจ้าของฐานข้อมูลมีสิทธิ์อยู่แล้ว)

---

## 3. ตั้งค่าตัวแปรสภาพแวดล้อม

สร้างไฟล์ `.env.local` ที่โฟลเดอร์หลักของโปรเจกต์ (หรือตั้งเป็นตัวแปรของระบบ/บริการ):

```env
DATABASE_URL=postgres://polo_app:รหัสผ่าน@localhost:5432/polo_preorder
BILLER_ID=012345678901234
BILLER_REF1=TESTREF1
```

| ตัวแปร | จำเป็น | ความหมาย |
|---|---|---|
| `DATABASE_URL` | ✅ | ที่อยู่ฐานข้อมูล — **ถ้าไม่ตั้ง แอปจะไม่ทำงานในโหมด production** |
| `BILLER_ID` | ✅ (แนะนำ) | Biller ID 15 หลักสำหรับสร้าง Thai QR Bill Payment (Tag 30) แบบล็อกยอดเงิน |
| `BILLER_REF1` | ✅ (เมื่อใช้ `BILLER_ID`) | ค่า Ref 1 ของ Biller (เช่น `TESTREF1`, `A-Z`/`a-z`/`0-9` สูงสุด 20 ตัว) ส่วน Ref 2 ระบบจะใส่เลขคำสั่งซื้อให้อัตโนมัติ |
| `BILLER_REF2` | — | ค่าสำรองของ Ref 2 กรณีไม่มีเลขคำสั่งซื้อ (ไม่จำเป็นต้องตั้ง) |
| `PORT` | — | พอร์ตของเว็บ (ค่าเริ่มต้น 3000) |
| `SESSION_COOKIE_SECURE` | — | ค่าเริ่มต้น `true` ใน production ตั้ง `false` **เฉพาะตอนทดสอบบนเครือข่ายภายในที่ยังไม่มี HTTPS** ไม่งั้นล็อกอินไม่ได้ |
| `PROMPTPAY_ID` | — | หมายเลขพร้อมเพย์ 10 หรือ 13 หลัก (ใช้เป็นทางเลือกสำรองเมื่อไม่ได้ตั้ง `BILLER_ID`) |
| `SMTP_USER` | — | อีเมลที่ใช้ส่งรหัส OTP ยืนยันอีเมลตอนสมัครสมาชิก — **ตั้งคู่กับ `SMTP_PASS` = เปิดระบบยืนยันอีเมล** ไม่ตั้ง = สมัครได้โดยไม่ต้องยืนยัน |
| `SMTP_PASS` | — | รหัสของบัญชีส่งอีเมล (ถ้าใช้ Gmail ต้องเป็น App Password 16 ตัว ไม่ใช่รหัสผ่านปกติ) |
| `SMTP_HOST` / `SMTP_PORT` | — | เซิร์ฟเวอร์ส่งอีเมล ค่าเริ่มต้น `smtp.gmail.com` / `465` — เปลี่ยนเมื่อใช้ SMTP ของมหาวิทยาลัย |
| `MAIL_FROM` | — | ชื่อและอีเมลผู้ส่งที่แสดงในอีเมล (ค่าเริ่มต้นใช้ `SMTP_USER`) |

> ⚠️ ห้ามนำไฟล์ `.env.local` ขึ้น Git (ตั้งค่า `.gitignore` ไว้แล้ว)

---

## 4. ติดตั้งและเปิดใช้งาน

```bash
git clone <ลิงก์ repository>
cd <โฟลเดอร์โปรเจกต์>

npm ci                 # ติดตั้งแพ็กเกจตาม package-lock.json (ห้ามตั้ง NODE_ENV=production ตอนรันคำสั่งนี้
                       # เพราะ npm จะข้ามเครื่องมือ drizzle-kit ที่ db:migrate ต้องใช้)
npm run db:migrate     # สร้าง/อัปเดตตารางตามไฟล์ใน drizzle/
npm run build          # สร้างเวอร์ชัน production
npm start              # เปิดเว็บ (พอร์ต 3000 หรือตาม PORT)
```

ไฟล์ SQL ของตารางทั้งหมดอยู่ในโฟลเดอร์ `drizzle/` (เช่น `0000_init.sql`) ถ้าต้องการตรวจก่อนรัน เปิดอ่านได้เลย
`npm run db:migrate` จดไว้ในตาราง `drizzle.__drizzle_migrations` ว่ารันไฟล์ไหนไปแล้ว รันซ้ำได้ไม่เสียหาย

### ให้ทำงานตลอดเวลา (ตัวอย่างด้วย systemd)

```ini
# /etc/systemd/system/polo-preorder.service
[Unit]
Description=SUT Engineering Polo Pre-order
After=network.target postgresql.service

[Service]
WorkingDirectory=/srv/polo-preorder
EnvironmentFile=/srv/polo-preorder/.env.local
Environment=NODE_ENV=production
ExecStart=/usr/bin/npm start
Restart=always
User=polo

[Install]
WantedBy=multi-user.target
```

---

## 5. Reverse proxy (ตัวอย่าง nginx)

```nginx
server {
    listen 443 ssl;
    server_name polo.eng.sut.ac.th;   # เปลี่ยนเป็นโดเมนจริง

    # ไฟล์สลิปใหญ่ได้ถึง 5 MB — ค่าเริ่มต้นของ nginx (1 MB) จะทำให้อัปโหลดไม่ได้
    client_max_body_size 10m;

    location / {
        proxy_pass http://127.0.0.1:3000;
        # จำเป็น: ระบบตรวจว่าคำขอส่งฟอร์มมาจากโดเมนเดียวกัน (กันการปลอมคำขอ)
        proxy_set_header Host $host;
        proxy_set_header X-Forwarded-Host $host;
        proxy_set_header X-Forwarded-Proto $scheme;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
    }
}
```

---

## 6. ตั้งบัญชีเจ้าหน้าที่ (แอดมิน)

ระบบไม่มีบัญชีแอดมินเริ่มต้น ให้ทำดังนี้:

1. เจ้าหน้าที่สมัครสมาชิกผ่านหน้าเว็บตามปกติ (`/th/register`)
2. ผู้ดูแลเซิร์ฟเวอร์รันคำสั่ง:
   ```bash
   npm run admin:make -- อีเมลของเจ้าหน้าที่ --finance   # Finance Admin (หน้าตรวจสลิป + Excel)
   npm run admin:make -- อีเมลของเจ้าหน้าที่ --pickup    # Pickup Admin (หน้ารับเสื้อ / จัดส่ง)
   ```
   หรือใช้ SQL: `UPDATE users SET role = 'admin', admin_scope = 'finance' WHERE email = 'อีเมล';`
3. เจ้าหน้าที่ออกจากระบบแล้วเข้าใหม่ จะเข้าหน้าหลังบ้านตามสิทธิ์ของตัวเอง (`/th/admin` หรือ `/th/admin/pickup`) ได้

ถอนสิทธิ์: `npm run admin:make -- อีเมล --remove`

---

## 7. สำรองและกู้คืนข้อมูล

```bash
# สำรอง (ควรตั้งเวลารันทุกวัน)
pg_dump -Fc -d polo_preorder -f polo_$(date +%F).dump

# กู้คืน
pg_restore -d polo_preorder --clean polo_YYYY-MM-DD.dump
```

ไฟล์สำรองมีข้อมูลส่วนบุคคลและสลิปการโอนเงินของนักศึกษา ต้องเก็บในที่ที่จำกัดสิทธิ์การเข้าถึง (PDPA)

---

## 8. อัปเดตเวอร์ชันใหม่

```bash
git pull
npm ci
npm run db:migrate     # ถ้ามีไฟล์ใหม่ใน drizzle/ จะอัปเดตตารางให้
npm run build
sudo systemctl restart polo-preorder
```

---

## 9. ข้อมูลในฐานข้อมูล

| ตาราง | เก็บอะไร |
|---|---|
| `users` | นักศึกษาและเจ้าหน้าที่ (รหัสผ่านเก็บแบบเข้ารหัส scrypt, สิทธิ์ 4 ระดับผ่าน `role`/`admin_scope`/`is_super_admin`, ยืนยันอีเมล OTP) |
| `sessions` | การล็อกอินที่ยังไม่หมดอายุ (เก็บค่า hash ของ token ไม่ใช่ token จริง) |
| `orders` | คำสั่งซื้อ เลข ENG-xxxxxx ออกจาก sequence `order_number_seq` รวมข้อมูลวิธีจัดส่ง (`pickup`/`shipping`), ค่าจัดส่ง, ที่อยู่ผู้รับ และเลขพัสดุ |
| `slips` | สลิปการโอน รวมตัวไฟล์ (คอลัมน์ `file_data`) |
| `admin_logs` | ประวัติการทำงานของแอดมิน (อนุมัติ/ปฏิเสธ, ส่งมอบหน้างาน, จัดส่งพัสดุ, แก้ไขคำสั่งซื้อ, ตั้งรอบจอง, สร้าง/ถอนสิทธิ์แอดมิน) เขียนเพิ่มอย่างเดียว |
| `app_settings` | ค่าตั้งค่าระบบ (เช่น ช่วงเวลาเปิด-ปิดรอบสั่งจอง) |

ล้าง session ที่หมดอายุแล้ว (ไม่บังคับ ทำเป็นครั้งคราว):
```sql
DELETE FROM sessions WHERE expires_at < now();
```

ดูประวัติการทำงานของแอดมิน 50 รายการล่าสุด:
```sql
SELECT l.created_at,
       COALESCE(l.admin_name, u.full_name) AS admin,
       l.details->>'orderNumber'  AS order_number,
       l.details->>'from'         AS from_status,
       l.details->>'to'           AS to_status
FROM admin_logs l
JOIN users u ON u.id = l.admin_id
ORDER BY l.created_at DESC
LIMIT 50;
```

---

## 10. ข้อจำกัดของเวอร์ชันนี้

- ยังไม่มี "ลืมรหัสผ่าน" — ถ้าผู้ใช้ลืมรหัสผ่าน ให้ติดต่อเจ้าหน้าที่หรือรอพัฒนาเพิ่ม
- การป้องกันลองรหัสผ่านผิดมีการจำกัดอัตราในหน่วยความจำแอปพลิเคชันแล้ว แต่สำหรับ production แนะนำตั้ง rate limit เพิ่มที่ nginx สำหรับ `/th/login` และ `/en/login`
- ระบบสร้าง QR พร้อมเพย์ / Thai QR Bill Payment จริง และส่งออก Excel 3 ชีต (`/api/admin/orders/export` ผูกสิทธิ์แอดมิน) พร้อมใช้งานแล้ว หากต้องการปรับราคาเสื้อหรือค่าจัดส่ง ให้แก้ค่า `UNIT_PRICE` / `SHIPPING_FEE` ใน `src/lib/pricing.ts` แล้ว build ใหม่
