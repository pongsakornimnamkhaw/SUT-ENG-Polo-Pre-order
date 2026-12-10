// เปิดลิงก์ชั่วคราว (https://xxxx.trycloudflare.com) ให้คนอื่นเข้ามาทดสอบเว็บที่รันอยู่ในเครื่องเรา
// วิธีใช้: เปิด npm run dev ไว้ก่อน แล้วเปิดอีกหน้าต่างรัน  npm run tunnel   (ปิดด้วย Ctrl + C)
// ต้องติดตั้ง cloudflared ก่อน 1 ครั้ง:  winget install --id Cloudflare.cloudflared
import { existsSync } from "node:fs";
import { spawn, spawnSync } from "node:child_process";
import path from "node:path";

// หาโปรแกรม cloudflared: ใน PATH ก่อน ถ้าไม่เจอค่อยหาตามที่ติดตั้งบน Windows
function findCloudflared() {
  const inPath = spawnSync(process.platform === "win32" ? "where" : "which", ["cloudflared"], { encoding: "utf8" });
  if (inPath.status === 0 && inPath.stdout.trim()) return inPath.stdout.trim().split(/\r?\n/)[0];

  const candidates = [
    "C:\\Program Files (x86)\\cloudflared\\cloudflared.exe",
    "C:\\Program Files\\cloudflared\\cloudflared.exe",
    process.env.LOCALAPPDATA && path.join(process.env.LOCALAPPDATA, "Microsoft", "WinGet", "Links", "cloudflared.exe"),
  ].filter(Boolean);
  return candidates.find((p) => existsSync(p)) ?? null;
}

const exe = findCloudflared();
if (!exe) {
  console.error("ไม่พบโปรแกรม cloudflared — ติดตั้งก่อนด้วยคำสั่ง:  winget install --id Cloudflare.cloudflared");
  process.exit(1);
}

const port = process.env.PORT ?? "3000";
console.log(`เปิดลิงก์ไปที่ http://localhost:${port} ... (ลิงก์จะขึ้นในกรอบด้านล่าง ต่อท้ายด้วย /th แล้วส่งให้คนทดสอบ)`);

// --protocol http2: เครือข่ายบางที่ (เช่น ในมหาลัย) บล็อกการเชื่อมต่อแบบ QUIC ซึ่งเป็นค่าเริ่มต้น
const child = spawn(exe, ["tunnel", "--no-autoupdate", "--protocol", "http2", "--url", `http://localhost:${port}`], {
  stdio: "inherit",
});
child.on("exit", (code) => process.exit(code ?? 0));
