import { createHmac, timingSafeEqual } from "crypto";
import { cookies } from "next/headers";

const cookieName = "mess_admin";
const maxAgeSeconds = 60 * 60 * 12;

function secret() {
  return process.env.AUTH_SECRET || process.env.ADMIN_PASSWORD || "dev-secret-change-me";
}

function sign(value: string) {
  return createHmac("sha256", secret()).update(value).digest("hex");
}

export function verifyPassword(password: string) {
  const expected = process.env.ADMIN_PASSWORD || "admin";
  const a = Buffer.from(password);
  const b = Buffer.from(expected);
  return a.length === b.length && timingSafeEqual(a, b);
}

export function createSessionCookie() {
  const expiry = Date.now() + maxAgeSeconds * 1000;
  const payload = `admin:${expiry}`;
  return `${payload}:${sign(payload)}`;
}

export function isValidSession(value?: string) {
  if (!value) return false;
  const [role, expiry, received] = value.split(":");
  if (role !== "admin" || !expiry || !received) return false;
  if (Number(expiry) < Date.now()) return false;
  const expected = sign(`${role}:${expiry}`);
  const a = Buffer.from(received);
  const b = Buffer.from(expected);
  return a.length === b.length && timingSafeEqual(a, b);
}

export async function requireAdmin() {
  const jar = await cookies();
  return isValidSession(jar.get(cookieName)?.value);
}

export async function setAdminCookie(value: string) {
  const jar = await cookies();
  jar.set(cookieName, value, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: maxAgeSeconds
  });
}

export async function clearAdminCookie() {
  const jar = await cookies();
  jar.delete(cookieName);
}
