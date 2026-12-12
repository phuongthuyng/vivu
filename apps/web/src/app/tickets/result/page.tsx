import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { AutoRefresh } from "@/components/auto-refresh";
import { authedApi } from "@/lib/api";
import { vnd } from "@/lib/format";
import { requireAccessToken } from "@/lib/session";
import { dayOf, hm, TICKET_STATUS } from "@/lib/tickets";

export const metadata: Metadata = { title: "Kết quả đặt vé" };

type SearchParams = Promise<Record<string, string | string[] | undefined>>;

export default function TicketResultPage({ searchParams }: { searchParams: SearchParams }) {
  return (
    <div className="mx-auto max-w-2xl px-6 py-12">
      <Suspense fallback={<div className="skeleton h-80 rounded-card" />}>
        <Result searchParams={searchParams} />
      </Suspense>
    </div>
  );
}

async function Result({ searchParams }: { searchParams: SearchParams }) {
  const sp = await searchParams;
  const type = sp.type === "flight" ? "flight" : "transport";
  const code = String(sp.code ?? "");
  const paid = sp.status === "success";
  const token = await requireAccessToken(`/tickets/result?type=${type}&code=${code}&status=${sp.status ?? ""}`);
  const client = authedApi(token);

  const view =
    type === "flight"
      ? await client.GET("/api/v1/flights/orders/{code}", { params: { path: { code } } }).then(({ data: o }) =>
          o && {
            status: o.status!, total: o.total!, title: `${o.airline} ${o.flightNumber} · ${o.origin} → ${o.destination}`,
            when: `${hm(o.departsAt)} ${dayOf(o.departsAt)}`, extra: o.pnr ? `PNR ${o.pnr}${o.ticketNumbers?.length ? ` · vé ${o.ticketNumbers.join(", ")}` : ""}` : "",
            refund: o.refundAmount,
          })
      : await client.GET("/api/v1/transport/orders/{code}", { params: { path: { code } } }).then(({ data: o }) =>
          o && {
            status: o.status!, total: o.total!, title: `${o.operatorName} · ${o.tripCode}`, when: `${hm(o.departsAt)} ${dayOf(o.departsAt)}`,
            extra: `Ghế ${o.seats?.join(", ")} · ${o.route}`, refund: o.refundAmount,
          });
  if (!view) return <p className="rounded-card bg-danger-subtle p-5 text-ink-danger">Không tìm thấy vé.</p>;

  const done = view.status === "CONFIRMED" || view.status === "TICKETED";
  const waiting = paid && view.status === "PENDING_PAYMENT";
  const s = TICKET_STATUS[view.status] ?? { label: view.status, tone: "" };
  return (
    <div className="rounded-card border border-line bg-surface p-8 text-center shadow-card">
      {waiting && <AutoRefresh />}
      <div className={`mx-auto mb-4 grid size-16 place-items-center rounded-full text-3xl text-white ${done ? "bg-brand" : waiting ? "bg-accent" : "bg-ink-tertiary"}`}>
        {done ? "✓" : waiting ? "…" : "!"}
      </div>
      <h1 className="text-2xl font-bold">{done ? "Đặt vé thành công!" : waiting ? (type === "flight" ? "Đang xuất vé với hãng…" : "Đang xác nhận…") : s.label}</h1>
      <div className="mx-auto mt-6 max-w-md rounded-control bg-surface-alt p-4 text-left text-sm">
        <div className="mb-2 flex items-center justify-between">
          <span className="font-mono text-lg font-bold text-ink-brand">{code}</span>
          <span className={`rounded-full px-3 py-1 text-xs font-semibold ${s.tone}`}>{s.label}</span>
        </div>
        <p className="font-semibold">{view.title}</p>
        <p className="text-ink-secondary">{view.when}</p>
        <p className="text-ink-secondary">{view.extra}</p>
        <p className="mt-2 font-semibold">Tổng: {vnd(view.total)}</p>
        {view.refund ? <p className="text-ink-success">Đã hoàn {vnd(view.refund)}</p> : null}
      </div>
      <Link href="/trips" className="mt-6 inline-block rounded-control border border-line px-6 py-3 font-semibold">Chuyến đi của tôi</Link>
    </div>
  );
}
