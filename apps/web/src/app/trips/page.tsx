import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { Cover } from "@/components/cover";
import { authedApi, unwrap } from "@/lib/api";
import { StatusBadge } from "@/lib/booking";
import { shortDate, vnd } from "@/lib/format";
import { dayOf, hm, TICKET_STATUS } from "@/lib/tickets";
import { requireAccessToken } from "@/lib/session";

export const metadata: Metadata = { title: "Chuyến đi của tôi" };

export default function TripsPage() {
  return (
    <div className="mx-auto max-w-4xl px-6 py-8">
      <h1 className="mb-5 text-2xl font-bold">Chuyến đi của tôi</h1>
      <Suspense fallback={<div className="skeleton h-64 rounded-card" />}>
        <Trips />
      </Suspense>
    </div>
  );
}

async function Trips() {
  const token = await requireAccessToken("/trips");
  const client = authedApi(token);
  const [page, tickets, flights] = await Promise.all([
    client.GET("/api/v1/bookings", { params: { query: { page: 0, size: 50 } } }).then(unwrap),
    client.GET("/api/v1/transport/orders").then(({ data }) => data ?? []),
    client.GET("/api/v1/flights/orders").then(({ data }) => data ?? []),
  ]);
  const items = page.items ?? [];
  const rows = [
    ...flights.map((o) => ({ key: o.code!, kind: "Máy bay", title: `${o.airline} ${o.flightNumber} · ${o.origin} → ${o.destination}`,
      when: `${hm(o.departsAt)} ${dayOf(o.departsAt)}`, sub: o.pnr ? `PNR ${o.pnr}` : "", status: o.status!, total: o.total!, at: o.createdAt!,
      href: `/tickets/result?type=flight&code=${o.code}` })),
    ...tickets.map((o) => ({ key: o.code!, kind: o.kind === "BUS" ? "Xe khách" : "Tàu hoả", title: `${o.operatorName} · ${o.tripCode}`,
      when: `${hm(o.departsAt)} ${dayOf(o.departsAt)}`, sub: `Ghế ${o.seats?.join(", ")}`, status: o.status!, total: o.total!, at: o.createdAt!,
      href: `/tickets/result?type=transport&code=${o.code}` })),
  ].sort((a, b) => b.at.localeCompare(a.at));
  if (items.length === 0 && rows.length === 0) {
    return (
      <div className="rounded-card border border-dashed border-line-strong bg-surface p-10 text-center">
        <p className="text-lg font-semibold">Bạn chưa có chuyến đi nào</p>
        <Link href="/" className="mt-3 inline-block font-semibold text-ink-brand">
          Tìm chỗ ở ngay →
        </Link>
      </div>
    );
  }
  return (
    <div className="flex flex-col gap-3">
      {rows.length > 0 && <h2 className="mt-2 font-bold">Vé xe, tàu, máy bay</h2>}
      {rows.map((r) => {
        const s = TICKET_STATUS[r.status] ?? { label: r.status, tone: "" };
        return (
          <Link key={r.key} href={r.href} className="flex flex-wrap items-center justify-between gap-3 rounded-card border border-line bg-surface p-4 shadow-card hover:shadow-raised">
            <div>
              <span className="mr-2 rounded bg-brand-subtle px-2 py-0.5 text-xs font-semibold text-ink-brand">{r.kind}</span>
              <span className="font-semibold">{r.title}</span>
              <p className="text-sm text-ink-secondary">{r.when} · {r.sub}</p>
              <p className="font-mono text-xs text-ink-tertiary">{r.key}</p>
            </div>
            <div className="flex flex-col items-end gap-2">
              <span className={`rounded-full px-3 py-1 text-xs font-semibold ${s.tone}`}>{s.label}</span>
              <span className="font-bold text-ink-brand">{vnd(r.total)}</span>
            </div>
          </Link>
        );
      })}
      {items.length > 0 && <h2 className="mt-2 font-bold">Khách sạn</h2>}
      {items.map((b) => (
        <Link key={b.code} href={`/trips/${b.code}`} className="flex overflow-hidden rounded-card border border-line bg-surface shadow-card hover:shadow-raised">
          <Cover scene="hotel-room" className="w-32 shrink-0" />
          <div className="flex flex-1 flex-wrap items-center justify-between gap-3 p-4">
            <div>
              <p className="font-semibold">{b.propertyName}</p>
              <p className="text-sm text-ink-secondary">
                {b.roomTypeName} · {shortDate(b.checkIn!)} – {shortDate(b.checkOut!)}
              </p>
              <p className="mt-1 font-mono text-xs text-ink-tertiary">{b.code}</p>
            </div>
            <div className="flex flex-col items-end gap-2">
              <StatusBadge status={b.status} />
              <span className="font-bold text-ink-brand">{vnd(b.total)}</span>
            </div>
          </div>
        </Link>
      ))}
    </div>
  );
}
