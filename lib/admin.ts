import { createHmac, timingSafeEqual } from "node:crypto";
import { io } from "next/cache";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { NextResponse } from "next/server";

export const ADMIN_COOKIE = "admin";

const SESSION_TTL_SECONDS = 60 * 60 * 8;

function getSecret(): string {
  const secret = process.env.COOKIE_SECRET;
  if (!secret) {
    throw new Error("COOKIE_SECRET is not set");
  }
  return secret;
}

function sign(payload: string): string {
  return createHmac("sha256", getSecret())
    .update(`admin.${payload}`)
    .digest("base64url");
}

function safeEqual(a: string, b: string): boolean {
  const given = Buffer.from(a);
  const wanted = Buffer.from(b);
  if (given.length !== wanted.length) {
    return false;
  }
  return timingSafeEqual(given, wanted);
}

/** Returns "<expiresAtMs>.<signature>" valid for 8 hours. */
export function createAdminToken(now = Date.now()): string {
  const payload = String(now + SESSION_TTL_SECONDS * 1000);
  return `${payload}.${sign(payload)}`;
}

/** Returns true only for an intact, unexpired admin token. */
export function readAdminToken(
  token: string | undefined,
  now = Date.now(),
): boolean {
  if (!token) {
    return false;
  }

  const separator = token.indexOf(".");
  if (separator < 1 || separator !== token.lastIndexOf(".")) {
    return false;
  }

  const payload = token.slice(0, separator);
  const signature = token.slice(separator + 1);

  if (!/^\d+$/.test(payload)) {
    return false;
  }

  const expiresAt = Number(payload);
  if (!Number.isSafeInteger(expiresAt) || expiresAt <= now) {
    return false;
  }

  return safeEqual(signature, sign(payload));
}

export function passwordsMatch(input: string, expected: string): boolean {
  return safeEqual(input, expected);
}

export function adminCookieOptions() {
  return {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax" as const,
    path: "/",
    maxAge: SESSION_TTL_SECONDS,
  };
}

export async function isAdmin(): Promise<boolean> {
  await io();

  const cookieStore = await cookies();
  return readAdminToken(cookieStore.get(ADMIN_COOKIE)?.value);
}

export async function requireAdminPage(): Promise<void> {
  if (!(await isAdmin())) {
    redirect("/admin/login");
  }
}

/** Returns a 401 response when not admin, otherwise null. */
export async function requireAdminApi(): Promise<NextResponse | null> {
  if (await isAdmin()) {
    return null;
  }
  return NextResponse.json({ error: "Not authorized." }, { status: 401 });
}
