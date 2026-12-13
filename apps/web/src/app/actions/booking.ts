"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { authedApi, WEB_URL } from "@/lib/api";
import { getSession } from "@/lib/session";

export type BookingFormState = { error?: string; fieldErrors?: Record<string, string> } | undefined;

async function tokenOr(returnTo: string) {
  const { accessToken, refreshToken } = await getSession();
  if (accessToken) return accessToken;
  const next = encodeURIComponent(returnTo);
  redirect(refreshToken ? `/auth/refresh?next=${next}` : `/login?next=${next}`);
}

/**
 * Creates the booking (rooms are held for 15 minutes) and sends the customer to the payment provider.
 * The idempotency key is generated when the form is rendered, so a double submit cannot create two bookings.
 */
export async function bookAndPay(_: BookingFormState, form: FormData): Promise<BookingFormState> {
  const returnTo = String(form.get("returnTo") ?? "/");
  const client = authedApi(await tokenOr(returnTo));
  const created = await client.POST("/api/v1/bookings", {
    params: { header: { "Idempotency-Key": String(form.get("idempotencyKey")) } },
    body: {
      roomTypeId: String(form.get("roomTypeId")),
      checkIn: String(form.get("checkIn")),
      checkOut: String(form.get("checkOut")),
      rooms: Number(form.get("rooms") ?? 1),
      guests: Number(form.get("guests") ?? 2),
      guest: {
        fullName: String(form.get("fullName") ?? ""),
        email: String(form.get("email") ?? ""),
        phone: String(form.get("phone") ?? ""),
      },
      specialRequests: String(form.get("specialRequests") ?? "") || undefined,
      voucherCode: String(form.get("voucherCode") ?? "") || undefined,
    },
  });
  if (created.response.status === 401) redirect(`/auth/refresh?next=${encodeURIComponent(returnTo)}`);
  if (!created.data) return problem(created.error);
  return startPayment(client, created.data.code!);
}

export async function retryPayment(code: string) {
  const client = authedApi(await tokenOr(`/trips/${code}`));
  const result = await startPayment(client, code);
  if (result?.error) redirect(`/trips/${code}?error=${encodeURIComponent(result.error)}`);
}

export async function cancelBooking(code: string) {
  const client = authedApi(await tokenOr(`/trips/${code}`));
  const { error } = await client.POST("/api/v1/bookings/{code}/cancel", {
    params: { path: { code } },
    body: { reason: "Khách huỷ trên website" },
  });
  revalidatePath(`/trips/${code}`);
  redirect(`/trips/${code}${error ? `?error=${encodeURIComponent(problem(error)?.error ?? "")}` : "?cancelled=1"}`);
}

async function startPayment(client: ReturnType<typeof authedApi>, code: string): Promise<BookingFormState> {
  const session = await client.POST("/api/v1/bookings/{code}/payments", {
    params: { path: { code } },
    body: { method: "SANDBOX", returnUrl: `${WEB_URL}/booking/result?code=${code}` },
  });
  if (!session.data?.redirectUrl) return problem(session.error);
  redirect(session.data.redirectUrl);
}

function problem(error: unknown): BookingFormState {
  const p = (error ?? {}) as { detail?: string; errors?: Record<string, string> };
  return { error: p.detail ?? "Không kết nối được máy chủ, vui lòng thử lại", fieldErrors: p.errors };
}
