import type { Metadata } from "next";
import Form from "next/form";
import Link from "next/link";
import { Suspense } from "react";
import { connection } from "next/server";
import { api } from "@/lib/api";
import { first, vnd, vnDatePlus } from "@/lib/format";
import { dayOf, duration, FARE_LABELS, hm } from "@/lib/tickets";

export const metadata: Metadata = { title: "Vé máy bay" };

type SearchParams = Promise<Record<string, string | string[] | undefined>>;

/** Figma W06 · Kết quả vé máy bay. */
export default function FlightsPage({ searchParams }: { searchParams: SearchParams }) {
  return (
    <>
      <section className="bg-brand">
        <div className="mx-auto max-w-6xl px-6 py-10 text-white">
          <h1 className="text-3xl font-extrabold">Vé máy bay nội địa</h1>
          <p className="text-white/85">So sánh giá các hãng · giá đã gồm thuế phí · nguồn vé: GDS mô phỏng (sandbox)</p>
        </div>
      </section>
      <div className="mx-auto max-w-6xl px-6 py-6">
        <Suspense fallback={<div className="skeleton h-64 rounded-card" />}>
          <Results searchParams={searchParams} />
        </Suspense>
      </div>
    </>
  );
}

async function Results({ searchParams }: { searchParams: SearchParams }) {
  await connection();
  const sp = await searchParams;
  const from = first(sp.from) ?? "SGN";
  const to = first(sp.to) ?? "HAN";
  const date = first(sp.date) ?? vnDatePlus(14);
  const adults = Number(first(sp.adults) ?? 1);
  const airports = (await api.GET("/api/v1/flights/airports")).data ?? [];
  const search = await api.GET("/api/v1/flights/search", { params: { query: { from, to, date, adults } } });
  const offers = search.data ?? [];
  const error = search.error as { detail?: string } | undefined;

  // One card per flight, with its fare families side by side.
  const flights = new Map<string, typeof offers>();
  offers.forEach((o) => flights.set(o.flightNumber!, [...(flights.get(o.flightNumber!) ?? []), o]));
  const field = "flex flex-col gap-1 rounded-control border border-line bg-surface px-4 py-2.5";
  const select = "bg-transparent font-semibold outline-none";

  return (
    <div className="flex flex-col gap-5">
      <Form action="/flights" className="grid gap-3 rounded-card bg-surface p-4 shadow-card md:grid-cols-[1fr_1fr_1fr_1fr_auto]">
        {(["from", "to"] as const).map((name) => (
          <label key={name} className={field}>
            <span className="text-xs font-medium text-ink-secondary">{name === "from" ? "Điểm đi" : "Điểm đến"}</span>
            <select name={name} defaultValue={name === "from" ? from : to} className={select}>
              {airports.map((a) => <option key={a.code} value={a.code}>{a.city} ({a.code})</option>)}
            </select>
          </label>
        ))}
        <label className={field}>
          <span className="text-xs font-medium text-ink-secondary">Ngày bay</span>
          <input type="date" name="date" defaultValue={date} className={select} />
        </label>
        <label className={field}>
          <span className="text-xs font-medium text-ink-secondary">Hành khách</span>
          <select name="adults" defaultValue={String(adults)} className={select}>
            {[1, 2, 3, 4, 5, 6].map((n) => <option key={n} value={n}>{n} người lớn</option>)}
          </select>
        </label>
        <button className="rounded-control bg-brand px-8 font-semibold text-white">Tìm chuyến bay</button>
      </Form>
      {error ? (
        <p className="rounded-card bg-danger-subtle p-5 text-ink-danger">{error.detail ?? "Không tìm được chuyến bay"}</p>
      ) : (
        <>
          <p className="text-sm text-ink-secondary">{flights.size} chuyến bay · {dayOf(`${date}T12:00:00+07:00`)} · {adults} hành khách</p>
          {[...flights.values()].map((fares) => {
            const f = fares[0];
            return (
              <div key={f.flightNumber} className="grid gap-4 rounded-card border border-line bg-surface p-5 shadow-card md:grid-cols-[220px_1fr]">
                <div className="flex flex-col justify-center gap-1">
                  <span className="font-semibold">{f.airline}</span>
                  <span className="text-sm text-ink-secondary">{f.flightNumber}</span>
                  <div className="mt-1 flex items-center gap-2 text-lg font-bold">
                    {hm(f.departsAt)} <span className="text-xs font-normal text-ink-tertiary">— {duration(f.durationMinutes)} —</span> {hm(f.arrivesAt)}
                  </div>
                  <span className="text-xs text-ink-secondary">{f.origin} → {f.destination} · bay thẳng</span>
                </div>
                <div className="grid gap-3 sm:grid-cols-3">
                  {fares.map((o) => (
                    <Link
                      key={o.offerId}
                      href={`/flights/checkout?${new URLSearchParams({ offerId: o.offerId!, price: String(o.pricePerAdult), adults: String(adults), label: `${o.airline} ${o.flightNumber} · ${o.origin}→${o.destination} · ${hm(o.departsAt)} ${dayOf(o.departsAt)}`, fare: o.fareFamily!, baggage: o.baggage! })}`}
                      className="flex flex-col gap-1 rounded-control border border-line p-3 hover:border-brand"
                    >
                      <span className="text-sm font-semibold">{FARE_LABELS[o.fareFamily!] ?? o.fareFamily}</span>
                      <span className="text-xs text-ink-secondary">{o.baggage}</span>
                      <span className="text-xs text-ink-secondary">{o.refundable ? "Hoàn huỷ có phí" : "Không hoàn huỷ"}</span>
                      <span className="mt-1 text-lg font-extrabold text-ink-brand">{vnd(o.pricePerAdult)}</span>
                      {(o.seatsLeft ?? 9) <= 3 && <span className="text-xs font-semibold text-ink-accent">Còn {o.seatsLeft} ghế</span>}
                    </Link>
                  ))}
                </div>
              </div>
            );
          })}
        </>
      )}
    </div>
  );
}
