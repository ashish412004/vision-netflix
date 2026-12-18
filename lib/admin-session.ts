import "server-only";
import { createHash, createHmac, timingSafeEqual } from "node:crypto";
import type { NextRequest } from "next/server";

export const adminCookie = "vision_admin";
export const sessionSeconds = 8 * 60 * 60;

export function adminConfig() {
  const password = process.env.ADMIN_PASSWORD;
  const secret = process.env.ADMIN_SESSION_SECRET;
  return password && password.length >= 16 && secret && secret.length >= 32
    ? { password, secret }
    : null;
}

export function sameValue(left: string, right: string) {
  const digest = (value: string) => createHash("sha256").update(value).digest();
  return timingSafeEqual(digest(left), digest(right));
}

function sign(expires: string, config: NonNullable<ReturnType<typeof adminConfig>>) {
  const passwordHash = createHash("sha256").update(config.password).digest("hex");
  return createHmac("sha256", config.secret).update(expires + "." + passwordHash).digest("hex");
}

export function newSession(config: NonNullable<ReturnType<typeof adminConfig>>) {
  const expires = String(Math.floor(Date.now() / 1000) + sessionSeconds);
  return expires + "." + sign(expires, config);
}

export function hasSession(request: NextRequest) {
  const config = adminConfig();
  const value = request.cookies.get(adminCookie)?.value;
  if (!config || !value || !/^\d{10,12}\.[a-f0-9]{64}$/.test(value)) return false;
  const [expires, signature] = value.split(".");
  return Number(expires) > Date.now() / 1000 && sameValue(signature, sign(expires, config));
}
