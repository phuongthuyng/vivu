import { NextResponse, type NextRequest } from "next/server";

const ACCESS = "vivu_at";
const REFRESH = "vivu_rt";
const USER = "vivu_user";
const API = process.env.VIVU_API_URL ?? "http://localhost:8080";

/**
 * Silent session renewal before rendering: when the 15-minute access token has expired but a refresh token exists,
 * rotate it here so pages (including client-side navigations and streamed Suspense boundaries) always see a valid
 * token. Pages no longer need to redirect mid-stream, which cannot set cookies.
 */
export async function proxy(request: NextRequest) {
  const refreshToken = request.cookies.get(REFRESH)?.value;
  if (request.cookies.has(ACCESS) || !refreshToken) return NextResponse.next();

  const secure = process.env.NODE_ENV === "production";
  const base = { httpOnly: true, sameSite: "lax" as const, secure, path: "/" };
  try {
    const res = await fetch(`${API}/api/v1/auth/refresh`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ refreshToken }),
    });
    if (res.ok) {
      const t = (await res.json()) as { accessToken: string; refreshToken: string; expiresIn: number; user: { fullName: string; email: string; roles: string[] } };
      const user = JSON.stringify({ name: t.user.fullName, email: t.user.email, roles: t.user.roles });
      // Make the new token visible to this very request…
      request.cookies.set(ACCESS, t.accessToken);
      request.cookies.set(REFRESH, t.refreshToken);
      request.cookies.set(USER, user);
      const response = NextResponse.next({ request });
      // …and persist it in the browser.
      response.cookies.set(ACCESS, t.accessToken, { ...base, maxAge: Math.max(60, t.expiresIn - 30) });
      response.cookies.set(REFRESH, t.refreshToken, { ...base, maxAge: 30 * 24 * 3600 });
      response.cookies.set(USER, user, { ...base, maxAge: 30 * 24 * 3600 });
      return response;
    }
    if (res.status === 401) {
      // Refresh token revoked or expired: sign out cleanly.
      request.cookies.delete(REFRESH);
      request.cookies.delete(USER);
      const response = NextResponse.next({ request });
      response.cookies.delete(REFRESH);
      response.cookies.delete(USER);
      return response;
    }
  } catch {
    // API unreachable: let the page render; it will show its own error state.
  }
  return NextResponse.next();
}

export const config = {
  // Pages only: skip static assets, images and the refresh route itself.
  matcher: ["/((?!_next/static|_next/image|favicon.ico|auth/refresh).*)"],
};
