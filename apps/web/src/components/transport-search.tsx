import Form from "next/form";
import Link from "next/link";
import { Suspense } from "react";
import { connection } from "next/server";
import { api, unwrap } from "@/lib/api";
import { first, vnd, vnDatePlus } from "@/lib/format";
import { dayOf, duration, hm } from "@/lib/tickets";

type Kind = "BUS" | "TRAIN";
type SearchParams = Promise<Record<string, string | string[] | undefined>>;

const COPY = {
  BUS: { title: "Vé xe khách", hero: "Giường nằm, limousine chất lượng cao", path: "/bus" },
  TRAIN: { title: "Vé tàu hoả", hero: "Tàu Thống Nhất và tàu chất lượng cao", path: "/train" },
};

/** Figma W12 · Kết quả xe khách / W13 · Kết quả tàu hoả. */
export function TransportSearchPage({ kind, searchParams }: { kind: Kind; searchParams: SearchParams }) {
  return (
    <>
      <section className="bg-brand">
        <div className="mx-auto max-w-6xl px-6 py-10 text-white">
          <h1 className="text-3xl font-extrabold">{COPY[kind].title}</h1>
          <p className="text-white/85">{COPY[kind].hero} · chọn ghế trực tiếp trên sơ đồ</p>
        </div>
      </section>
      <div className="mx-auto max-w-6xl px-6 py-6">
        <Suspense fallback={<div className="skeleton h-64 rounded-card" />}>
          <Results kind={kind} searchParams={searchParams} />
        </Suspense>
      </div>
    </>
  );
}

async function Results({ kind, searchParams }: { kind: Kind; searchParams: SearchParams }) {
  await connection();
  const sp = await searchParams;
  const routes = (await api.GET("/api/v1/transport/routes").then(unwrap).catch(() => [])).filter((r) => r.kind === kind);
  const selected = first(sp.route) ?? (routes[0] ? `${routes[0].fromSlug}:${routes[0].toSlug}` : "");
  const [from, to] = selected.split(":");
  const date = first(sp.date) ?? vnDatePlus(3);
  const trips = from && to
    ? await api.GET("/api/v1/transport/trips", { params: { query: { kind, from, to, date } } }).then(unwrap).catch(() => [])
    : [];
  const field = "flex flex-col gap-1 rounded-control border border-line bg-surface px-4 py-2.5";

  return (
    <div className="flex flex-col gap-5">
      <Form action={COPY[kind].path} className="grid gap-3 rounded-card bg-surface p-4 shadow-card md:grid-cols-[2fr_1fr_auto]">
        <label className={field}>
          <span className="text-xs font-medium text-ink-secondary">Tuyến</span>
          <select name="route" defaultValue={selected} className="bg-transparent font-semibold outline-none">
            {routes.map((r) => (
              <option key={`${r.fromSlug}:${r.toSlug}`} value={`${r.fromSlug}:${r.toSlug}`}>
                {r.fromCity} → {r.toCity}
              </option>
            ))}
          </select>
        </label>
        <label className={field}>
          <span className="text-xs font-medium text-ink-secondary">Ngày đi</span>
          <input type="date" name="date" defaultValue={date} className="bg-transparent font-semibold outline-none" />
        </label>
        <button className="rounded-control bg-brand px-8 font-semibold text-white">Tìm chuyến</button>
      </Form>
      <p className="text-sm text-ink-secondary">{trips.length} chuyến · {dayOf(`${date}T12:00:00+07:00`)}</p>
      {trips.length === 0 ? (
        <p className="rounded-card border border-dashed border-line-strong bg-surface p-8 text-center text-ink-secondary">Không có chuyến phù hợp.</p>
      ) : (
        trips.map((t) => (
          <Link key={t.id} href={`/transport/${t.id}`} className="grid items-center gap-5 rounded-card border border-line bg-surface p-5 shadow-card hover:shadow-raised md:grid-cols-[220px_1fr_180px]">
            <div>
              <div className="flex items-center gap-2">
                {kind === "TRAIN" && <span className="rounded bg-brand px-2 py-0.5 text-sm font-bold text-white">{t.code}</span>}
                <span className="font-semibold">{t.operator}</span>
              </div>
              <div className="text-sm text-ink-secondary">★ {t.rating} · {t.vehicle}</div>
            </div>
            <div className="flex items-center gap-3">
              <div>
                <div className="text-2xl font-bold">{hm(t.departsAt)}</div>
                <div className="text-xs text-ink-secondary">{t.originStation}</div>
              </div>
              <div className="flex flex-1 items-center gap-2 text-xs text-ink-tertiary">
                <span className="h-px flex-1 bg-line-strong" />
                {duration(t.durationMinutes)}
                <span className="h-px flex-1 bg-line-strong" />
              </div>
              <div className="text-right">
                <div className="text-2xl font-bold">{hm(t.arrivesAt)}</div>
                <div className="text-xs text-ink-secondary">{t.destinationStation}</div>
              </div>
            </div>
            <div className="text-right">
              <div className="text-xs text-ink-tertiary">Từ</div>
              <div className="text-xl font-extrabold text-ink-brand">{vnd(t.priceFrom)}</div>
              <div className={`text-xs ${(t.seatsLeft ?? 0) <= 5 ? "font-semibold text-ink-accent" : "text-ink-secondary"}`}>Còn {t.seatsLeft} chỗ</div>
            </div>
          </Link>
        ))
      )}
    </div>
  );
}
