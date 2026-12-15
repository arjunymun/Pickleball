import { NextResponse } from "next/server";
import { paymentMode } from "@/lib/academy/gateway";
import {
  OWNER_SESSION_COOKIE,
  OWNER_SESSION_MAX_AGE_SECONDS,
  safeAdminRedirectPath,
  signOwnerSessionToken,
  verifyOwnerAccessCode,
} from "@/lib/academy/owner-gate";

function cookieOptions(maxAge = OWNER_SESSION_MAX_AGE_SECONDS) {
  return {
    httpOnly: true,
    sameSite: "lax" as const,
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge,
  };
}

export async function POST(request: Request) {
  if (paymentMode() === "live") {
    return NextResponse.json(
      { error: "Use authorized staff account sign-in." },
      { status: 403 },
    );
  }

  let body: { code?: unknown } | null = null;
  try {
    body = (await request.json()) as { code?: unknown };
  } catch {
    return NextResponse.json(
      { error: "Invalid request payload." },
      { status: 400 },
    );
  }

  const candidate = typeof body?.code === "string" ? body.code : "";
  if (!verifyOwnerAccessCode(candidate)) {
    return NextResponse.json(
      { error: "Invalid owner access key." },
      { status: 401 },
    );
  }

  const response = NextResponse.json({ ok: true });
  response.cookies.set(
    OWNER_SESSION_COOKIE,
    signOwnerSessionToken(),
    cookieOptions(),
  );
  return response;
}

export async function GET(request: Request) {
  const url = new URL(request.url);
  if (paymentMode() === "live") {
    return NextResponse.redirect(
      new URL("/sign-in?next=%2Fadmin", request.url),
      303,
    );
  }

  const key = url.searchParams.get("key");
  const nextPath = safeAdminRedirectPath(url.searchParams.get("next"));

  if (!verifyOwnerAccessCode(key)) {
    return NextResponse.redirect(
      new URL("/admin?access=denied", request.url),
      303,
    );
  }

  const response = NextResponse.redirect(new URL(nextPath, request.url), 303);
  response.cookies.set(
    OWNER_SESSION_COOKIE,
    signOwnerSessionToken(),
    cookieOptions(),
  );
  return response;
}

export async function DELETE() {
  const response = NextResponse.json({ ok: true });
  response.cookies.set(OWNER_SESSION_COOKIE, "", cookieOptions(0));
  return response;
}
