import { createHash, createHmac, timingSafeEqual } from "node:crypto";
import { safeReturnPath } from "@/components/auth/safe-return";

export const OWNER_SESSION_COOKIE = "doon_owner_session";
export const OWNER_SESSION_MAX_AGE_SECONDS = 60 * 60 * 24 * 7;

export function getOwnerAccessCode(): string {
  return (process.env.ACADEMY_OWNER_ACCESS_CODE || "DOON-OWNER-2026").trim();
}

function getSigningSecret(): string {
  return (
    process.env.ACADEMY_OWNER_SESSION_SECRET || "doon-academy-owner-gate-v1"
  ).trim();
}

function sha256Digest(value: string): Buffer {
  return createHash("sha256").update(value, "utf8").digest();
}

export function signOwnerSessionToken(code = getOwnerAccessCode()): string {
  return createHmac("sha256", getSigningSecret())
    .update(`owner-session:${code}`, "utf8")
    .digest("hex");
}

export function verifyOwnerAccessCode(
  candidate: string | null | undefined,
  expected = getOwnerAccessCode(),
): boolean {
  if (typeof candidate !== "string") return false;
  const trimmed = candidate.trim();
  const normalizedExpected = expected.trim();
  if (!trimmed || !normalizedExpected) return false;
  return timingSafeEqual(
    sha256Digest(trimmed),
    sha256Digest(normalizedExpected),
  );
}

export function hasValidOwnerCookie(
  cookieValue: string | null | undefined,
  code = getOwnerAccessCode(),
): boolean {
  if (typeof cookieValue !== "string" || !cookieValue.trim()) return false;
  const expected = signOwnerSessionToken(code);
  const actualBuf = Buffer.from(cookieValue.trim(), "utf8");
  const expectedBuf = Buffer.from(expected, "utf8");
  if (actualBuf.length !== expectedBuf.length) return false;
  return timingSafeEqual(actualBuf, expectedBuf);
}

export function safeAdminRedirectPath(raw: string | null | undefined): string {
  const path = safeReturnPath(raw, "/admin");
  return path.startsWith("/admin") ? path : "/admin";
}
