import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { retryPayment } from "@/app/actions/booking";
import { AutoRefresh } from "@/components/auto-refresh";
import { authedApi, unwrap } from "@/lib/api";
import { StatusBadge } from "@/lib/booking";
import { first, shortDate, vnd } from "@/lib/format";
import { requireAccessToken } from "@/lib/session";

export const metadata: Metadata = { title: "Kết quả thanh toán" };

type SearchParams = Promise<Record<string, string | string[] | undefined>>;

export default function ResultPage({ searchParams }: { searchParams: SearchParams }) {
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
  const code = first(sp.code) ?? "";
  const paid = first(sp.status) === "success";
  const token = await requireAccessToken(`/booking/result?code=${code}&status=${first(sp.status) ?? ""}`);
  const b = await authedApi(token).GET("/api/v1/bookings/{code}", { params: { path: { code } } }).then(unwrap);

  const confirmed = b.status === "CONFIRMED";
  const waiting = paid && b.status === "PENDING_PAYMENT";

  return (
    <div className="rounded-card border border-line bg-surface p-8 text-center shadow-card">
      {waiting && <AutoRefresh />}
      <div className={`mx-auto mb-4 grid size-16 place-items-center rounded-full text-3xl text-white ${confirmed ? "bg-brand" : waiting ? "bg-accent" : "bg-ink-tertiary"}`}>
        {confirmed ? "✓" : waiting ? "…" : "!"}
      </div>
      <h1 className="text-2xl font-bold">
        {confirmed ? "Đặt phòng thành công!" : waiting ? "Đang xác nhận thanh toán…" : "Thanh toán chưa hoàn tất"}
      </h1>
      <p className="mt-1 text-ink-secondary">
        {confirmed
          ? `Email xác nhận đã được gửi tới ${b.guestEmail}.`
          : waiting
            ? "Ngân hàng đã báo thành công, Vivu đang xác nhận với khách sạn. Trang sẽ tự cập nhật."
            : "Phòng vẫn được giữ cho bạn đến khi hết thời gian giữ chỗ."}
      </p>
      <div className="mx-auto mt-6 max-w-sm rounded-control bg-surface-alt p-4 text-left text-sm">
        <div className="mb-2 flex items-center justify-between">
          <span className="font-mono text-lg font-bold text-ink-brand">{b.code}</span>
          <StatusBadge status={b.status} />
        </div>
        <p className="font-semibold">{b.propertyName}</p>
        <p className="text-ink-secondary">
          {b.roomTypeName} · {shortDate(b.checkIn!)} – {shortDate(b.checkOut!)}
        </p>
        <p className="mt-2 font-semibold">Tổng: {vnd(b.total)}</p>
      </div>
      <div className="mt-6 flex justify-center gap-3">
        {!confirmed && !waiting && b.status === "PENDING_PAYMENT" && (
          <form action={retryPayment.bind(null, b.code!)}>
            <button className="rounded-control bg-accent px-6 py-3 font-semibold text-white">Thanh toán lại</button>
          </form>
        )}
        <Link href={`/trips/${b.code}`} className="rounded-control border border-line px-6 py-3 font-semibold">
          Xem chi tiết đơn
        </Link>
      </div>
    </div>
  );
}
