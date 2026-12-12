"use server";

import { redirect } from "next/navigation";
import { authedApi, WEB_URL } from "@/lib/api";
import { getSession } from "@/lib/session";

export type TicketFormState =
  | { error?: string; fieldErrors?: Record<string, string>; newPricePerAdult?: number }
  | undefined;

async function token(returnTo: string) {
  const { accessToken, refreshToken } = await getSession();
  if (accessToken) return accessToken;
  const next = encodeURIComponent(returnTo);
  redirect(refreshToken ? `/auth/refresh?next=${next}` : `/login?next=${next}`);
}

function problem(error: unknown): TicketFormState {
  const p = (error ?? {}) as { detail?: string; errors?: Record<string, string>; newPricePerAdult?: number };
  return { error: p.detail ?? "Không kết nối được máy chủ", fieldErrors: p.errors, newPricePerAdult: p.newPricePerAdult };
}

/** Holds the selected seats (10 min) and sends the customer to the payment provider. */
export async function bookSeats(_: TicketFormState, form: FormData): Promise<TicketFormState> {
  const returnTo = String(form.get("returnTo") ?? "/bus");
  const client = authedApi(await token(returnTo));
  const seats = String(form.get("seats") ?? "").split(",").filter(Boolean);
  if (seats.length === 0) return { error: "Vui lòng chọn ít nhất một ghế" };
  const created = await client.POST("/api/v1/transport/orders", {
    params: { header: { "Idempotency-Key": String(form.get("idempotencyKey")) } },
    body: {
      tripId: String(form.get("tripId")),
      seats,
      passengerName: String(form.get("passengerName") ?? ""),
      passengerPhone: String(form.get("passengerPhone") ?? ""),
      passengerEmail: String(form.get("passengerEmail") ?? ""),
    },
  });
  if (!created.data) return problem(created.error);
  const code = created.data.code!;
  const session = await client.POST("/api/v1/transport/orders/{code}/payments", {
    params: { path: { code } },
    body: { method: "SANDBOX", returnUrl: `${WEB_URL}/tickets/result?type=transport&code=${code}` },
  });
  if (!session.data?.redirectUrl) return problem(session.error);
  redirect(session.data.redirectUrl);
}

/**
 * Re-prices and holds a PNR. If the airline changed the fare, returns the new price so the customer can confirm it
 * (the next submit sends the new expected price).
 */
export async function bookFlight(_: TicketFormState, form: FormData): Promise<TicketFormState> {
  const returnTo = String(form.get("returnTo") ?? "/flights");
  const client = authedApi(await token(returnTo));
  const passengers = form.getAll("passenger").map(String).map((s) => s.trim()).filter(Boolean);
  const created = await client.POST("/api/v1/flights/orders", {
    params: { header: { "Idempotency-Key": String(form.get("idempotencyKey")) } },
    body: {
      offerId: String(form.get("offerId")),
      expectedPricePerAdult: Number(form.get("expectedPricePerAdult")),
      passengers,
      contactEmail: String(form.get("contactEmail") ?? ""),
      contactPhone: String(form.get("contactPhone") ?? ""),
    },
  });
  if (!created.data) return problem(created.error);
  const code = created.data.code!;
  const session = await client.POST("/api/v1/flights/orders/{code}/payments", {
    params: { path: { code } },
    body: { method: "SANDBOX", returnUrl: `${WEB_URL}/tickets/result?type=flight&code=${code}` },
  });
  if (!session.data?.redirectUrl) return problem(session.error);
  redirect(session.data.redirectUrl);
}
