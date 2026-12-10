import crypto from "crypto";
import { cookies } from "next/headers";
import type { NextRequest } from "next/server";

export const ADMIN_COOKIE_NAME = "murillo_admin_session";
const SESSION_PAYLOAD = "murilloalvesdev-admin-v1";

export function isAuthConfigured(): boolean {
  return Boolean(process.env.ADMIN_PASSWORD && process.env.ADMIN_PASSWORD.trim().length > 0);
}

function getSigningSecret(): string {
  return (
    process.env.SESSION_SECRET ||
    process.env.ADMIN_PASSWORD ||
    "local-dev-secret"
  );
}

export function createSessionToken(): string {
  const hmac = crypto
    .createHmac("sha256", getSigningSecret())
    .update(SESSION_PAYLOAD)
    .digest("hex");
  return hmac;
}

export function verifySessionToken(token: string | undefined): boolean {
  if (!isAuthConfigured()) return true;
  if (!token) return false;
  const expected = createSessionToken();
  const a = Buffer.from(token);
  const b = Buffer.from(expected);
  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
}

export function verifyPassword(input: string): boolean {
  const expected = process.env.ADMIN_PASSWORD;
  if (!expected) return true;
  const a = Buffer.from(input);
  const b = Buffer.from(expected);
  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
}

export async function isServerAdminAuthenticated(): Promise<boolean> {
  if (!isAuthConfigured()) return true;
  const store = await cookies();
  const token = store.get(ADMIN_COOKIE_NAME)?.value;
  return verifySessionToken(token);
}

export function isRequestAdminAuthenticated(req: NextRequest): boolean {
  if (!isAuthConfigured()) return true;
  const token = req.cookies.get(ADMIN_COOKIE_NAME)?.value;
  return verifySessionToken(token);
}
