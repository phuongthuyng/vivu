import type { Metadata } from "next";
import { Suspense } from "react";
import { FlightCheckoutForm } from "@/components/flight-checkout-form";
import { first } from "@/lib/format";
import { getSession, requireAccessToken } from "@/lib/session";
import { FARE_LABELS } from "@/lib/tickets";

export const metadata: Metadata = { title: "Thông tin hành khách" };

type SearchParams = Promise<Record<string, string | string[] | undefined>>;

export default function FlightCheckoutPage({ searchParams }: { searchParams: SearchParams }) {
  return (
    <div className="mx-auto max-w-2xl px-6 py-8">
      <Suspense fallback={<div className="skeleton h-96 rounded-card" />}>
        <Checkout searchParams={searchParams} />
      </Suspense>
    </div>
  );
}

async function Checkout({ searchParams }: { searchParams: SearchParams }) {
  const sp = await searchParams;
  const params = new URLSearchParams(Object.entries(sp).map(([k, v]) => [k, first(v) ?? ""]));
  await requireAccessToken(`/flights/checkout?${params}`);
  const { user } = await getSession();
  const adults = Number(first(sp.adults) ?? 1);
  return (
    <div className="flex flex-col gap-4 rounded-card border border-line bg-surface p-6 shadow-card">
      <div>
        <h1 className="text-2xl font-bold">Thông tin hành khách</h1>
        <p className="text-ink-secondary">{first(sp.label)}</p>
        <p className="text-sm text-ink-secondary">Hạng {FARE_LABELS[first(sp.fare) ?? ""] ?? first(sp.fare)} · {first(sp.baggage)}</p>
      </div>
      <FlightCheckoutForm
        adults={adults}
        price={Number(first(sp.price))}
        user={{ name: user?.name ?? "", email: user?.email ?? "" }}
        hidden={{ offerId: first(sp.offerId) ?? "", idempotencyKey: crypto.randomUUID(), returnTo: `/flights/checkout?${params}` }}
      />
      <p className="text-xs text-ink-tertiary">Giá được xác nhận lại với hãng trước khi giữ chỗ. Chỗ giữ trong 15 phút; vé xuất sau khi thanh toán.</p>
    </div>
  );
}
