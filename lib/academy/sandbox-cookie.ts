export const SANDBOX_COOKIE_NAME = "academy_sandbox_role";

export type SandboxRole = "player" | "owner";

export function parseSandboxRole(
  value: string | null | undefined,
): SandboxRole | null {
  if (value === "player" || value === "owner") return value;
  return null;
}
