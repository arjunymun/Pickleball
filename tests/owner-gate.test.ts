import { describe, expect, it } from "vitest";
import {
  getOwnerAccessCode,
  hasValidOwnerCookie,
  safeAdminRedirectPath,
  signOwnerSessionToken,
  verifyOwnerAccessCode,
} from "@/lib/academy/owner-gate";

describe("owner portal authorization gate", () => {
  it("verifies owner access keys safely using constant-time hashing", () => {
    expect(verifyOwnerAccessCode("DOON-OWNER-2026", "DOON-OWNER-2026")).toBe(
      true,
    );
    expect(verifyOwnerAccessCode("  DOON-OWNER-2026  ", "DOON-OWNER-2026")).toBe(
      true,
    );
    expect(verifyOwnerAccessCode("wrong-key", "DOON-OWNER-2026")).toBe(false);
    expect(verifyOwnerAccessCode("", "DOON-OWNER-2026")).toBe(false);
    expect(verifyOwnerAccessCode(null, "DOON-OWNER-2026")).toBe(false);
    expect(getOwnerAccessCode().length).toBeGreaterThan(0);
  });

  it("signs and verifies HMAC owner session cookies cleanly", () => {
    const token = signOwnerSessionToken("SECRET-KEY-1");
    expect(hasValidOwnerCookie(token, "SECRET-KEY-1")).toBe(true);
    expect(hasValidOwnerCookie(`${token.slice(0, -2)}00`, "SECRET-KEY-1")).toBe(
      false,
    );
    expect(hasValidOwnerCookie(token, "SECRET-KEY-2")).toBe(false);
    expect(hasValidOwnerCookie(undefined, "SECRET-KEY-1")).toBe(false);
  });

  it("restricts invite redirect paths to internal admin routes", () => {
    expect(safeAdminRedirectPath("/admin/analytics")).toBe("/admin/analytics");
    expect(safeAdminRedirectPath("/admin/customers")).toBe("/admin/customers");
    expect(safeAdminRedirectPath("/app")).toBe("/admin");
    expect(safeAdminRedirectPath("//evil.example/admin")).toBe("/admin");
  });
});
