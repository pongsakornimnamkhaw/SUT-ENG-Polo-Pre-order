---
name: SUT Engineering Polo Pre-Order
description: ระบบสั่งจองเสื้อโปโลสำนักวิชาวิศวกรรมศาสตร์ มทส. คมชัด มั่นใจ และอ่านง่ายเหมือนป้ายของสำนักวิชาฯ
colors:
  burgundy: "#800020"
  burgundy-hover: "#6B001B"
  burgundy-deep: "#4E0014"
  burgundy-tint: "#F8ECEE"
  orange: "#F26522"
  gold: "#A67436"
  gold-soft: "#E9D9C2"
  ink: "#1B1617"
  ink-soft: "#5C5456"
  ink-faint: "#877E80"
  sut-gray: "#6D6E70"
  page: "#F5F2F1"
  surface: "#FFFFFF"
  surface-sunken: "#F0ECEA"
  line: "#E7E1DF"
  line-strong: "#CEC5C2"
  pending-bg: "#FFF2D9"
  pending-fg: "#9A5B00"
  verified-bg: "#E4F3EA"
  verified-fg: "#1B7A43"
  rejected-bg: "#FCE8E6"
  rejected-fg: "#B42318"
typography:
  display:
    fontFamily: "Bai Jamjuree, sans-serif"
    fontSize: "60px"
    fontWeight: 700
    lineHeight: 1.08
  headline:
    fontFamily: "Bai Jamjuree, sans-serif"
    fontSize: "36px"
    fontWeight: 700
    lineHeight: 1.2
  headline-sm:
    fontFamily: "Bai Jamjuree, sans-serif"
    fontSize: "28px"
    fontWeight: 700
    lineHeight: 1.2
  numeral:
    fontFamily: "Bai Jamjuree, sans-serif"
    fontSize: "44px"
    fontWeight: 700
    lineHeight: 1
  title-lg:
    fontFamily: "Bai Jamjuree, sans-serif"
    fontSize: "24px"
    fontWeight: 700
    lineHeight: 1.25
  title:
    fontFamily: "Bai Jamjuree, sans-serif"
    fontSize: "20px"
    fontWeight: 700
    lineHeight: 1.5
  title-sm:
    fontFamily: "Bai Jamjuree, sans-serif"
    fontSize: "18px"
    fontWeight: 600
    lineHeight: 1.5
  body-lg:
    fontFamily: "IBM Plex Sans Thai, sans-serif"
    fontSize: "16px"
    fontWeight: 400
    lineHeight: 1.7
  body:
    fontFamily: "IBM Plex Sans Thai, sans-serif"
    fontSize: "15px"
    fontWeight: 400
    lineHeight: 1.6
  body-sm:
    fontFamily: "IBM Plex Sans Thai, sans-serif"
    fontSize: "14px"
    fontWeight: 400
    lineHeight: 1.6
  label:
    fontFamily: "IBM Plex Sans Thai, sans-serif"
    fontSize: "13px"
    fontWeight: 600
    lineHeight: 1.6
  caption:
    fontFamily: "IBM Plex Sans Thai, sans-serif"
    fontSize: "12px"
    fontWeight: 400
    lineHeight: 1.5
rounded:
  sm: "8px"
  md: "10px"
  lg: "14px"
  xl: "20px"
  full: "999px"
spacing:
  xs: "6px"
  sm: "10px"
  md: "16px"
  lg: "24px"
  xl: "40px"
  container: "1280px"
components:
  button-primary:
    backgroundColor: "{colors.burgundy}"
    textColor: "{colors.surface}"
    typography: "{typography.title-sm}"
    rounded: "{rounded.md}"
    padding: "12px 26px"
  button-primary-hover:
    backgroundColor: "{colors.burgundy-hover}"
  button-primary-active:
    backgroundColor: "{colors.burgundy-deep}"
  button-secondary:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.burgundy}"
    rounded: "{rounded.md}"
    padding: "12px 26px"
  button-secondary-hover:
    backgroundColor: "{colors.burgundy-tint}"
  button-ghost:
    backgroundColor: "transparent"
    textColor: "{colors.burgundy}"
    rounded: "{rounded.md}"
    padding: "12px 26px"
  input:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.ink}"
    rounded: "{rounded.md}"
    height: "48px"
    padding: "0 14px"
  card:
    backgroundColor: "{colors.surface}"
    rounded: "{rounded.xl}"
    padding: "32px"
  size-chip:
    backgroundColor: "{colors.page}"
    textColor: "{colors.ink}"
    rounded: "{rounded.sm}"
    height: "40px"
  status-pending:
    backgroundColor: "{colors.pending-bg}"
    textColor: "{colors.pending-fg}"
    typography: "{typography.label}"
    rounded: "{rounded.full}"
    padding: "5px 12px"
  status-verified:
    backgroundColor: "{colors.verified-bg}"
    textColor: "{colors.verified-fg}"
    typography: "{typography.label}"
    rounded: "{rounded.full}"
    padding: "5px 12px"
  status-rejected:
    backgroundColor: "{colors.rejected-bg}"
    textColor: "{colors.rejected-fg}"
    typography: "{typography.label}"
    rounded: "{rounded.full}"
    padding: "5px 12px"
  nav-link-active:
    textColor: "{colors.burgundy}"
    typography: "{typography.title-sm}"
---

# Design System: SUT Engineering Polo Pre-Order

## Overview

**Creative North Star: "The Faculty Signboard" (ป้ายสำนักวิชา)**

เว็บนี้คือป้ายและเคาน์เตอร์ของสำนักวิชาวิศวกรรมศาสตร์ในรูปแบบออนไลน์ คมชัด มั่นใจ อ่านจากไกลก็รู้เรื่อง เหมือนป้ายบอกทางในอาคารเรียน
- **สีเลือดหมู** เป็นเจ้าของพื้นที่ใหญ่ทั้งผืน ได้แก่ hero, แผงหน้าเข้าสู่ระบบ, footer, หัวตาราง และปุ่มหลัก
- **แถบสีทอง** เป็นลายเซ็นที่คั่นระหว่างพื้นเลือดหมูกับเนื้อหา
- **ส่วนทำงาน** (ฟอร์ม รายการ สรุปยอด) อยู่บนการ์ดขาวที่ลอยจากพื้นหินอ่อนสีอุ่นเล็กน้อย

ตัวอักษรหัวข้อและตัวเลขใช้ Bai Jamjuree ซึ่งเป็นตัวเหลี่ยม เส้นตรง ให้ความรู้สึกงานวิศวกรรมทั้งภาษาไทยและอังกฤษ ส่วนเนื้อหาใช้ IBM Plex Sans Thai ที่อ่านสบาย หน้าของนักศึกษาโล่งและพาไปทีละขั้น หน้าแอดมินแน่นขึ้นได้แต่ต้องอ่านเร็ว

**Key Characteristics:**
- สีเลือดหมูครองพื้นที่เป็นผืน ไม่ใช่โรยเป็นจุดเล็ก ๆ ทั่วหน้า
- แถบทองหนา 4–6px ที่ขอบล่างของ hero, ขอบบนของ footer และขอบของแผงหน้าเข้าสู่ระบบ ส่วนหัวข้อของแต่ละช่วงมีแถบทองสั้น 40×3px อยู่ด้านบน
- ตัวเลขใหญ่และหนา (ราคา เลขขั้นตอน 01–04 ยอดรวม) ใช้ Bai Jamjuree และกว้างเท่ากันทุกตัว
- ตัวอักษร "ENGi" ขนาดใหญ่จาง ๆ (ทึบแสง 4–5%) เป็นลายพื้นหลังบนพื้นเลือดหมูเท่านั้น
- ไม่มีป้ายเล็กเหนือหัวข้อ (eyebrow) หัวข้อพูดเองได้

## Colors

### Primary
- **SUT Burgundy** (`burgundy`): สีของสำนักวิชาฯ (บังคับ) ใช้เป็นพื้น hero แผงซ้ายหน้าเข้าสู่ระบบ หัวตาราง ปุ่มหลัก ลิงก์ เมนูที่เลือก ยอดเงิน และเลขขั้นตอน
- **Burgundy Hover / Deep** (`burgundy-hover`, `burgundy-deep`): สีปุ่มตอน hover และตอนกด ส่วน `burgundy-deep` ใช้เป็นพื้นของ footer
- **Burgundy Blush** (`burgundy-tint`): สีตอน hover ของปุ่มรอง พื้นรูปสินค้า กล่องติดต่อ และวง focus ของช่องกรอก

### Secondary
- **Faculty Gold** (`gold`): สีของสำนักวิชาฯ (บังคับ) ใช้เป็นแถบลายเซ็นและจุดเล็ก ๆ เช่น จุดท้ายคำว่า "Polo." ห้ามใช้เป็นสีข้อความเนื้อหา
- **Gold Soft** (`gold-soft`): ข้อความเน้นบนพื้นเลือดหมู เช่น บรรทัดที่ 2 ของหัวข้อ hero และสีปุ่มขาวตอน hover บน hero

### Tertiary
- **Faculty Orange** (`orange`): สีของสำนักวิชาฯ (บังคับ) ใช้เฉพาะจุดสัญญาณเล็ก ๆ เช่น จุดกะพริบในป้าย "เปิดรับจอง"

### Neutral
- **Ink** (`ink`): ข้อความหลักและหัวข้อ
- **Ink Soft** (`ink-soft`): คำอธิบายและข้อความรอง
- **Ink Faint** (`ink-faint`): วันที่ placeholder และข้อความที่สำคัญน้อยที่สุด
- **Stone Page** (`page`): พื้นหลังของหน้า เป็นเทาหินอมแดงอ่อน ๆ ไม่ใช่สีครีม
- **Surface / Sunken** (`surface`, `surface-sunken`): `surface` คือการ์ดและช่องกรอก ส่วน `surface-sunken` คือพื้นที่ยุบลงไป เช่น ปุ่มสลับภาษา และปุ่มเครื่องหมายบวกใน FAQ
- **Line / Line Strong** (`line`, `line-strong`): เส้นขอบทั่วไป ส่วน `line-strong` ใช้กับเส้นประในกล่องสรุปยอดและขอบตอน hover

### Named Rules
**The Field Not Freckles Rule.** สีเลือดหมูต้องครองพื้นที่เป็นผืนใหญ่ หรือใช้กับสิ่งที่กดได้และตัวเลขสำคัญเท่านั้น ห้ามโรยเป็นพื้นหลังเล็ก ๆ หลายจุดในหน้าเดียว

**The One Voice Rule.** มีแค่สีเลือดหมูที่บอกว่า "กดได้" ห้ามใช้ส้มหรือทองกับปุ่มหรือลิงก์

**The Token Only Rule.** สีทุกตัวมาจาก `globals.css` ห้ามเขียนรหัสสีตรง ๆ ยกเว้นสีของป้ายสถานะและกล่องแจ้งเตือน (เหลือง เขียว แดง น้ำเงิน)

## Typography

**Heading / Numeral Font:** Bai Jamjuree (500, 600, 700) — `font-heading` และ `font-display`
**Body Font:** IBM Plex Sans Thai (400, 500, 600) — `font-sans`

**Character:** Bai Jamjuree มีหัวเหลี่ยมและเส้นตรงเหมือนตัวอักษรบนแบบงานวิศวกรรม แต่ยังเป็นมิตรเพราะมุมไม่แหลม คู่กับ IBM Plex Sans Thai ที่สงบและอ่านง่ายในย่อหน้ายาว

### Hierarchy
- **Display** (700, 40 → 52 → 60px, line-height 1.08): หัวข้อ hero และ "Engineering Polo." ในหน้าเลือกไซซ์ (สูงสุด 76px)
- **Headline** (700, 28px บนมือถือ / 36–40px บนจอใหญ่): หัวข้อหน้า และหัวข้อของแต่ละช่วงในหน้าแรก
- **Numeral** (700, 44px, line-height 1): ราคา ยอดชำระ และเลขขั้นตอน 01–04
- **Title** (700, 19–24px): หัวข้อการ์ด เช่น ตารางไซซ์ คำถามที่พบบ่อย และสรุปคำสั่งซื้อ
- **Title small** (600, 18px): เลขคำสั่งซื้อ เมนู และข้อความในปุ่ม
- **Body** (400, 15–16px, line-height 1.6–1.7): เนื้อหา ความยาวบรรทัดไม่เกินประมาณ 60 ตัวอักษร
- **Label** (600, 13–14px): label ของฟอร์ม ป้ายสถานะ และหัวตาราง
- **Caption** (400, 12px): วันที่และหมายเหตุ

### Named Rules
**The Signboard Numeral Rule.** ตัวเลขที่ผู้ใช้ต้องอ่าน เช่น ราคา ยอด ไซซ์ และเลขคำสั่งซื้อ ต้องใช้ `font-heading` ซึ่งตั้งให้ตัวเลขกว้างเท่ากันไว้แล้ว

**The No Eyebrow Rule.** ห้ามใส่ข้อความเล็กตัวพิมพ์ใหญ่เหนือหัวข้อ เช่น "HOW IT WORKS" ถ้าต้องการเครื่องหมายนำสายตา ให้ใช้แถบทองสั้นแทน

**The Same Card, Same Size Rule.** การ์ดที่วางคู่กันต้องใช้ขนาดตัวอักษรชุดเดียวกัน

## Layout

- **คอนเทนเนอร์:** กว้างสูงสุด 1280px อยู่กลางจอ ระยะข้าง 24px บนมือถือและ 40px บนจอ sm ขึ้นไป header ใช้คอนเทนเนอร์เดียวกัน ขอบซ้ายของโลโก้และเนื้อหาจึงตรงกันทุกหน้า
- **หน้าแรก:** hero เลือดหมูเต็มแถบ → ขั้นตอน (พื้นขาว) → สินค้า + ตารางไซซ์/FAQ (พื้น page) → footer ระยะบนล่างของแต่ละช่วง 64–96px
- **หน้าทำงาน** (ชำระเงิน สลิป คำสั่งซื้อ): ซ้ายเป็นงานหลัก ขวาเป็นคอลัมน์สรุป 380–440px บนมือถือเรียงเป็นคอลัมน์เดียว
- **หน้าเข้าสู่ระบบ:**
  - จอใหญ่: แผงเลือดหมู 42% ค้างอยู่กับที่ตอนเลื่อน มีแถบทองด้านขวา
  - มือถือ: แสดงโลโก้สีเลือดหมูด้านบนแทนแผงซ้าย
- **ขนาดกดได้:** ปุ่มและช่องกรอกสูง 48px ปุ่มเล็กในการ์ดสูงอย่างน้อย 40px

## Elevation & Depth

การ์ดขาวมีเส้นขอบ `line` คู่กับเงานุ่มที่ทิ้งตัวลงด้านล่าง ปุ่มหลักมีเงาสีเลือดหมูจาง ๆ ให้ดูกดได้ ส่วนบนพื้นเลือดหมู การ์ดสินค้าใช้เงาเข้มและเอียง 2° เหมือนป้ายแขวนเสื้อ

### Shadow Vocabulary
- **Card rest** (`shadow-card`): การ์ดหลักทุกใบ
- **Card hover** (`hover:shadow-card-hover`): การ์ดที่กดได้ เงาอมเลือดหมูนิด ๆ
- **Button lift** (`0 8px 18px -10px rgba(128,0,32,0.7)`): ปุ่มหลัก ไซซ์ที่เลือก และแท็บที่ active
- **Overlay** (`shadow-xl`): popup, dropdown และปฏิทิน

### Named Rules
**The Gentle Lift Rule.** มีแค่ 4 ระดับข้างบน การ์ดต้องมีทั้งเส้นขอบและเงา ห้ามสร้างเงาแบบใหม่

## Shapes

- **ทรงแคปซูล:** ป้ายสถานะ, แท็บกรอง, ปุ่มสลับภาษา และ avatar
- **8px:** ป้ายไซซ์ และปุ่มลด/เพิ่มจำนวน
- **10px:** ปุ่ม ช่องกรอก และ dropdown
- **14px:** การ์ดย่อย, รูปรายละเอียดเสื้อ, Stepper และกล่องไฟล์สลิป
- **20px:** การ์ดหลัก, modal และรูปสินค้า

เส้นประ `line-strong` ใช้คั่นยอดรวมในกล่องสรุป เหมือนรอยฉีกของใบเสร็จ

## Components

### Buttons
- **Shape:** โค้ง 10px, padding 12px × 26px, ตัวอักษร Bai Jamjuree 600 ขนาด 16px
- **Primary:** พื้นเลือดหมูพร้อมเงาปุ่ม ตอน hover สีเข้มขึ้นและเงาชัดขึ้น ตอนกดเลื่อนลง 1px
- **Secondary:** พื้นขาว ขอบเลือดหมู 1.5px ตอน hover เป็นพื้นชมพูจาง
- **Ghost:** ไม่มีพื้น ตอน hover เป็นพื้นชมพูจาง
- **On burgundy:** ปุ่มหลักเป็นพื้นขาวตัวอักษรเลือดหมู (hover เป็น `gold-soft`) ปุ่มรองเป็นขอบขาวโปร่ง

### Status Badges
ทรงแคปซูลสูง 31px มีจุดกลม 8px สีเดียวกับตัวอักษร 3 สี (รอ / ผ่าน / ไม่ผ่าน) ป้าย "เปิดจอง" บนการ์ดสินค้าใช้สีเขียวแบบเดียวกัน

### Step Route (Signature)
ขั้นตอนการสั่งจองบนหน้าแรก:
- แต่ละขั้นมีเลข 01–04 ขนาด 44px สีเลือดหมู ตามด้วยไอคอนในวงกลมขอบ `line`
- จอ xl มีเส้นต่อไปยังขั้นถัดไป ตอน hover เส้นทองจะวิ่งไปตามเส้น และวงไอคอนกลายเป็นสีเลือดหมู
- ไม่มีกล่องการ์ดครอบ

### Cards / Containers
- **Corner:** 20px (การ์ดหลัก) / 16px (การ์ดคำสั่งซื้อในรายการ)
- **Background:** `surface` วางบน `page`
- **Border + Shadow:** 1px `line` + `shadow-card`
- **Padding:** 24px บนมือถือ / 32–40px บนจอใหญ่

### Inputs / Fields
- **Style:** สูง 48px, โค้ง 10px, ขอบ `line` (hover เป็น `line-strong`), label ใช้ Label 14px 600 สี `ink` วางไว้เหนือช่อง
- **Focus:** ขอบเลือดหมูพร้อมวง `burgundy-tint` 3px (ตั้งไว้ใน `globals.css`)
- **Error:** ขอบและข้อความ `rejected-fg`

### Navigation
- **Header:** พื้นขาว มีเงาบางด้านล่าง เมนูใช้ Bai Jamjuree
- **Active:** ตัวอักษรเลือดหมู มีแถบ 3px วางทับขอบล่างของ header พอดี
- **Hover:** แถบเปลี่ยนเป็น `line-strong`

### Size Chips
ป้ายไซซ์ในหน้าแรกหน้าตาเหมือนป้ายไซซ์ที่เย็บติดคอเสื้อ: สูง 40px, พื้น `page`, ขอบ `line`, Bai Jamjuree ในหน้าเลือกไซซ์ ปุ่มที่เลือกเป็นพื้นเลือดหมูพร้อมเงาปุ่ม

### Footer
ตอนจบของหน้า คู่กับ hero: พื้น `burgundy-deep` มีแถบทอง 4px ด้านบน และตัวอักษร "ENGi" ใหญ่จาง ๆ (ทึบแสง 4%) ล้นขอบล่างขวา
- **จอ lg:** 12 คอลัมน์ — ตราสำนักวิชา (4) | ที่อยู่ (6, แบ่งหน่วยงานกับที่อยู่ไปรษณีย์วางคู่กัน) | เมนู (2)
- **หัวข้อคอลัมน์:** Bai Jamjuree 14px สี `gold-soft` มีแถบทองสั้น 24×2px ด้านล่าง
- **ลิงก์เมนู:** ลูกศรสีทองนำหน้า ตอน hover ตัวอักษรเป็นขาวเต็มและลูกศรขยับไปทางขวา บนแท็บเล็ตเรียงแนวนอน
- **ลิขสิทธิ์:** มีเส้น `white/10` คั่นด้านบน

## Do's and Don'ts

### Do:
- **Do** ใช้สีจากชื่อใน `globals.css` เท่านั้น (`bg-burgundy`, `text-ink`, `border-line` ฯลฯ)
- **Do** ใช้แถบทองเป็นตัวคั่นระหว่างพื้นเลือดหมูกับเนื้อหา และวางแถบสั้น 40×3px เหนือหัวข้อของแต่ละช่วง
- **Do** ใช้ `font-heading` กับตัวเลขทุกตัวที่ผู้ใช้ต้องอ่าน
- **Do** ใช้ไอคอน SVG เส้น 1.8px แทนอักขระพิเศษอย่าง ⚠ ⓘ × − +
- **Do** ตรวจทุกหน้าทั้งภาษาไทยและอังกฤษ ที่ความกว้าง 390px และ 1440px

### Don't:
- **Don't** เปลี่ยนสีเลือดหมู ส้ม ทอง หรือโลโก้ ENGi
- **Don't** ใส่ข้อความ eyebrow เหนือหัวข้อ
- **Don't** ใช้เทาเย็นของ Tailwind (`zinc`, `gray`) หรือสีแดง/เขียวของ Tailwind (`red-700`, `green-50`) ให้ใช้สีสถานะของระบบแทน
- **Don't** ใช้ฟอนต์ serif ตัวเอียง หรือพื้นสีครีม (ทิศทางเดิมที่เลิกใช้แล้ว)
- **Don't** ซ้อนการ์ดในการ์ด ถ้าต้องจัดกลุ่มภายในการ์ด ให้ใช้เส้นคั่นแทน
