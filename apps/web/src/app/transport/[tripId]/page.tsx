import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { SeatPicker } from "@/components/seat-picker";
import { api } from "@/lib/api";
import { requireAccessToken, getSession } from "@/lib/session";
import { dayOf, duration, hm } from "@/lib/tickets";

export const metadata: Metadata = { title: "Chọn ghế" };

type Props = { params: Promise<{ tripId: string }> };

export default function TripPage({ params }: Props) {
  return (
    <div className="mx-auto max-w-6xl px-6 py-6">
      <Suspense fallback={<div className="skeleton h-96 rounded-card" />}>
        <Trip params={params} />
      </Suspense>
    </div>
  );
}

async function Trip({ params }: Props) {
  const { tripId } = await params;
  await requireAccessToken(`/transport/${tripId}`);
  const { user } = await getSession();
  const { data } = await api.GET("/api/v1/transport/trips/{id}", { params: { path: { id: tripId } } });
  if (!data?.trip) notFound();
  const t = data.trip;
  return (
    <div className="flex flex-col gap-5">
      <header className="flex flex-wrap items-end justify-between gap-3 rounded-card border border-line bg-surface p-5">
        <div>
          <p className="text-sm text-ink-secondary">{t.operator} · {t.code} · {t.vehicle}</p>
          <h1 className="text-2xl font-extrabold">{t.originCity} → {t.destinationCity}</h1>
          <p className="text-sm text-ink-secondary">{t.originStation} → {t.destinationStation}</p>
        </div>
        <div className="text-right">
          <div className="text-xl font-bold">{hm(t.departsAt)} → {hm(t.arrivesAt)}</div>
          <div className="text-sm text-ink-secondary">{dayOf(t.departsAt)} · {duration(t.durationMinutes)} · còn {t.seatsLeft} chỗ</div>
        </div>
      </header>
      <SeatPicker
        seats={data.seats ?? []}
        user={{ name: user?.name ?? "", email: user?.email ?? "" }}
        hidden={{ tripId, idempotencyKey: crypto.randomUUID(), returnTo: `/transport/${tripId}` }}
      />
    </div>
  );
}
