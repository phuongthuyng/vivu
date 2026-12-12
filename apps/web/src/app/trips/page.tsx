import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { Cover } from "@/components/cover";
import { authedApi, unwrap } from "@/lib/api";
import { StatusBadge } from "@/lib/booking";
import { shortDate, vnd } from "@/lib/format";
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
  const page = await authedApi(token).GET("/api/v1/bookings", { params: { query: { page: 0, size: 50 } } }).then(unwrap);
  const items = page.items ?? [];
  if (items.length === 0) {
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
