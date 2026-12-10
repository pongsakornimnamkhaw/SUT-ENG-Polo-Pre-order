// สร้าง "ข้อความเข้ารหัส" ของรหัสผ่าน สำหรับใส่ในรายชื่อ super admin ของทีม (src/server/team-super-admins.ts)
// วิธีใช้: npm run admin:hash   แล้วพิมพ์รหัสผ่านตามที่ถาม (ตัวอักษรจะไม่แสดงบนจอ)
// ผลลัพธ์รูปแบบเดียวกับที่ระบบเก็บในฐานข้อมูล (scrypt$<salt>$<hash>) — ถอดกลับเป็นรหัสจริงไม่ได้
import { randomBytes, scrypt } from "node:crypto";
import { promisify } from "node:util";

const scryptAsync = promisify(scrypt);

function askHidden(question) {
  return new Promise((resolve) => {
    const stdin = process.stdin;
    process.stdout.write(question);
    let value = "";
    if (!stdin.isTTY) {
      // รันแบบส่งค่าผ่าน pipe (เช่นในสคริปต์) → อ่านทั้งบรรทัด
      stdin.setEncoding("utf8");
      stdin.on("data", (chunk) => (value += chunk));
      stdin.on("end", () => resolve(value.replace(/\r?\n$/, "")));
      return;
    }
    stdin.setRawMode(true);
    stdin.resume();
    stdin.setEncoding("utf8");
    stdin.on("data", function onData(ch) {
      if (ch === "\r" || ch === "\n") {
        stdin.setRawMode(false);
        stdin.pause();
        stdin.off("data", onData);
        process.stdout.write("\n");
        resolve(value);
      } else if (ch === "\u0003") {
        process.exit(1); // Ctrl+C
      } else if (ch === "\u007f" || ch === "\b") {
        value = value.slice(0, -1);
      } else {
        value += ch;
      }
    });
  });
}

const password = await askHidden("รหัสผ่าน: ");
if (password.length < 8) {
  console.error("รหัสผ่านต้องมีอย่างน้อย 8 ตัวอักษร");
  process.exit(1);
}
const salt = randomBytes(16);
const hash = await scryptAsync(password, salt, 64);
console.log(`scrypt$${salt.toString("base64")}$${hash.toString("base64")}`);
