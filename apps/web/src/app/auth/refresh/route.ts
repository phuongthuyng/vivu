import { NextResponse, type NextRequest } from "next/server";
import { api } from "@/lib/api";
import { clearSession, getSession, safeNext, setSession } from "@/lib/session";

/** Exchanges the refresh token (rotation happens server-side in the API) and returns to where the user was. */
export async function GET(request: NextRequest) {
  const next = safeNext(request.nextUrl.searchParams.get("next"));
  const { refreshToken } = await getSession();
  if (refreshToken) {
    const { data } = await api.POST("/api/v1/auth/refresh", { body: { refreshToken } });
    if (data) {
      await setSession(data);
      return NextResponse.redirect(new URL(next, request.url));
    }
  }
  await clearSession();
  return NextResponse.redirect(new URL(`/login?next=${encodeURIComponent(next)}`, request.url));
}
