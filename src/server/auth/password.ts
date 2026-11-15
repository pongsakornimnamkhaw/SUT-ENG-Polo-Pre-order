// เข้ารหัสรหัสผ่านก่อนเก็บลงฐานข้อมูล (ห้ามเก็บรหัสผ่านจริงเด็ดขาด)
// ใช้ scrypt ที่มากับ Node.js — ช้าโดยตั้งใจ เพื่อให้เดารหัสผ่านแบบสุ่มยาก
import "server-only";
import { randomBytes, scrypt, timingSafeEqual } from "node:crypto";
import { promisify } from "node:util";

const scryptAsync = promisify(scrypt) as (password: string, salt: Buffer, keylen: number) => Promise<Buffer>;
const KEY_LENGTH = 64;

/** คืนค่ารูปแบบ "scrypt$<salt>$<hash>" สำหรับเก็บในคอลัมน์ users.password_hash */
export async function hashPassword(password: string): Promise<string> {
  const salt = randomBytes(16);
  const hash = await scryptAsync(password, salt, KEY_LENGTH);
  return `scrypt$${salt.toString("base64")}$${hash.toString("base64")}`;
}

/** ตรวจว่ารหัสผ่านที่กรอกตรงกับค่าที่เก็บไว้หรือไม่ */
export async function verifyPassword(password: string, stored: string): Promise<boolean> {
  const [algorithm, saltB64, hashB64] = stored.split("$");
  if (algorithm !== "scrypt" || !saltB64 || !hashB64) return false;
  const expected = Buffer.from(hashB64, "base64");
  const actual = await scryptAsync(password, Buffer.from(saltB64, "base64"), expected.length);
  // เทียบแบบใช้เวลาเท่ากันเสมอ ป้องกันการเดาจากเวลาที่ใช้
  return actual.length === expected.length && timingSafeEqual(actual, expected);
}
