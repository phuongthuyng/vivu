import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import type { Schemas } from "@vivu/api-client";

/**
 * Tokens live in httpOnly cookies, so browser JavaScript (and any XSS) can never read them.
 * The access token cookie expires with the JWT; the refresh token cookie lasts 30 days.
 */
const ACCESS = "vivu_at";
const REFRESH = "vivu_rt";
const USER = "vivu_user";

export type SessionUser = { name: string; email: string; roles: string[] };

const base = { httpOnly: true, sameSite: "lax" as const, secure: process.env.NODE_ENV === "production", path: "/" };

export async function setSession(t: Schemas["TokenResponse"]) {
  const c = await cookies();
  c.set(ACCESS, t.accessToken!, { ...base, maxAge: Math.max(60, (t.expiresIn ?? 900) - 30) });
  c.set(REFRESH, t.refreshToken!, { ...base, maxAge: 30 * 24 * 3600 });
  const user: SessionUser = { name: t.user?.fullName ?? "", email: t.user?.email ?? "", roles: t.user?.roles ?? [] };
  c.set(USER, JSON.stringify(user), { ...base, maxAge: 30 * 24 * 3600 });
}

export async function clearSession() {
  const c = await cookies();
  [ACCESS, REFRESH, USER].forEach((n) => c.delete(n));
}

export async function getSession() {
  const c = await cookies();
  const raw = c.get(USER)?.value;
  let user: SessionUser | undefined;
  try {
    user = raw ? (JSON.parse(raw) as SessionUser) : undefined;
  } catch {
    user = undefined;
  }
  return { accessToken: c.get(ACCESS)?.value, refreshToken: c.get(REFRESH)?.value, user };
}

/** Only same-site relative paths are accepted as post-login destinations (prevents open redirects). */
export function safeNext(next: string | null | undefined, fallback = "/") {
  return next && next.startsWith("/") && !next.startsWith("//") && !next.startsWith("/\\") ? next : fallback;
}

/**
 * Returns a valid access token or redirects: to the refresh route if a refresh token exists
 * (cookies can only be written in route handlers / server actions), otherwise to the login page.
 */
export async function requireAccessToken(returnTo: string): Promise<string> {
  // Per-user data is always rendered at request time, never during prerendering or shared caching.
  await connection();
  const s = await getSession();
  if (s.accessToken) return s.accessToken;
  const next = encodeURIComponent(safeNext(returnTo));
  redirect(s.refreshToken ? `/auth/refresh?next=${next}` : `/login?next=${next}`);
}
