// รายชื่อ super admin ของทีมพัฒนา (สูงสุด 3 คน)
// ทุกครั้งที่เว็บเริ่มทำงาน (เครื่องพัฒนาและเซิร์ฟเวอร์จริง) ระบบจะ:
//   - สร้างบัญชีให้คนที่ยังไม่มี ด้วยรหัสผ่านเริ่มต้นด้านล่าง และบังคับเปลี่ยนรหัสตอนล็อกอินครั้งแรก
//   - บัญชีที่มีอยู่แล้ว → ตั้งเป็น super admin โดยไม่แตะรหัสผ่าน
//   - super admin ที่ไม่อยู่ในรายชื่อนี้ → ถอนสิทธิ์ super admin (ยังเป็นแอดมินทั่วไปอยู่)
//
// passwordHash = ข้อความเข้ารหัสของรหัสผ่านเริ่มต้น (ห้ามใส่รหัสผ่านจริงในไฟล์นี้เด็ดขาด)
// สร้างได้ด้วย: npm run admin:hash
export const MAX_TEAM_SUPER_ADMINS = 3;

export type TeamSuperAdmin = { email: string; fullName: string; passwordHash: string };

export const TEAM_SUPER_ADMINS: TeamSuperAdmin[] = [
  {
    email: "pongsakornimnamkhaw@gmail.com",
    fullName: "Pongsakorn",
    passwordHash:
      "scrypt$L5j5Fw5kLI2xTu4KvHAdaw==$VJOz298HythGR4WIpkCbdVHMeT78+hTaCL3jyhcYYXookq7qSte10mAYCpI25VWYYvzlCWiyAU1ian6Zcb+tHA==",
  },
  {
    email: "pothikorn.j@gmail.com",
    fullName: "Pothikorn",
    passwordHash:
      "scrypt$ISJ8K7n69vgudFu03rqaMQ==$x03QUcUf3xiD9iXV6ufUFx8rW6CnGw2MA37QM8gwimKeI9vvH8V8TR4pnn0E5rvN5WCTl3vK7F50I/X7dWQhcQ==",
  },
  {
    email: "c.chokkoed@gmail.com",
    fullName: "Chokchai Chokkoed",
    passwordHash:
      "scrypt$Q69LOB2UYBv+zjWEmNHw6Q==$t1le6bBU8F/1hYNM+GGPjJ2JEYLMBkqBeCRCx/Cm8fXbHtC0pW43ztkWrU2ZN6jdQ0rD9a7FRoLczsoxsQEGqg==",
  },
];
