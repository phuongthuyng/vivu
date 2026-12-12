import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { cancelBooking, retryPayment } from "@/app/actions/booking";
import { ConfirmButton } from "@/components/confirm-button";
import { authedApi } from "@/lib/api";
import { dateTime, StatusBadge } from "@/lib/booking";
import { first, shortDate, vnd } from "@/lib/format";
import { requireAccessToken } from "@/lib/session";

export const metadata: Metadata = { title: "Chi tiết đặt chỗ" };

type Props = { params: Promise<{ code: string }>; searchParams: Promise<Record<string, string | string[] | undefined>> };

export default function TripPage(props: Props) {
  return (
    <div className="mx-auto max-w-4xl px-6 py-8">
      <Suspense fallback={<div className="skeleton h-96 rounded-card" />}>
        <Trip {...props} />
      </Suspense>
    </div>
  );
}

async function Trip({ params, searchParams }: Props) {
  const [{ code }, sp] = await Promise.all([params, searchParams]);
  const token = await requireAccessToken(`/trips/${code}`);
  const { data: b } = await authedApi(token).GET("/api/v1/bookings/{code}", { params: { path: { code } } });
  if (!b) notFound();
  const error = first(sp.error);
  const freeUntil = b.freeCancellationUntil ? new Date(b.freeCancellationUntil) : null;
  const canCancel = b.status === "PENDING_PAYMENT" || b.status === "CONFIRMED";

  return (
    <div className="flex flex-col gap-5">
      <nav className="text-sm text-ink-secondary">
        <Link href="/trips" className="text-ink-brand">
          Chuyến đi của tôi
        </Link>{" "}
        › {b.code}
      </nav>
      {error && <p className="rounded-control bg-danger-subtle p-4 text-ink-danger">{error}</p>}
      {first(sp.cancelled) && b.status === "CANCELLED" && (
        <p className="rounded-control bg-success-subtle p-4 text-ink-success">
          Đã huỷ đơn. {b.refundAmount ? `Số tiền hoàn ${vnd(b.refundAmount)} sẽ về tài khoản trong 3–5 ngày làm việc.` : ""}
        </p>
      )}
      <div className="grid gap-5 md:grid-cols-[1fr_320px]">
        <section className="rounded-card border border-line bg-surface p-6 shadow-card">
          <div className="mb-4 flex items-center justify-between">
            <h1 className="text-2xl font-bold">{b.propertyName}</h1>
            <StatusBadge status={b.status} />
          </div>
          <div className="grid grid-cols-3 gap-3 text-sm">
            {[
              ["Nhận phòng", shortDate(b.checkIn!)],
              ["Trả phòng", shortDate(b.checkOut!)],
              ["Phòng & khách", `${b.rooms} × ${b.roomTypeName} · ${b.guests} khách`],
            ].map(([k, v]) => (
              <div key={k} className="rounded-control bg-surface-alt p-3">
                <div className="text-xs text-ink-secondary">{k}</div>
                <div className="font-semibold">{v}</div>
              </div>
            ))}
          </div>
          <dl className="mt-5 grid grid-cols-2 gap-y-2 text-sm">
            <dt className="text-ink-secondary">Người nhận phòng</dt>
            <dd className="text-right">{b.guestName}</dd>
            <dt className="text-ink-secondary">Liên hệ</dt>
            <dd className="text-right">
              {b.guestPhone} · {b.guestEmail}
            </dd>
            {b.specialRequests && (
              <>
                <dt className="text-ink-secondary">Yêu cầu</dt>
                <dd className="text-right">{b.specialRequests}</dd>
              </>
            )}
            <dt className="text-ink-secondary">Đặt lúc</dt>
            <dd className="text-right">{dateTime(b.createdAt)}</dd>
            {b.status === "PENDING_PAYMENT" && (
              <>
                <dt className="text-ink-secondary">Giữ chỗ đến</dt>
                <dd className="text-right font-semibold text-ink-accent">{dateTime(b.expiresAt)}</dd>
              </>
            )}
          </dl>
          <div className="mt-5 rounded-control bg-success-subtle p-4 text-sm text-ink-success">
            {freeUntil ? `Huỷ miễn phí trước ${dateTime(b.freeCancellationUntil)}. ` : "Đã quá hạn huỷ miễn phí. "}
            Sau thời hạn đó hoàn 50%; không huỷ online từ ngày nhận phòng.
          </div>
        </section>
        <aside className="flex h-fit flex-col gap-3">
          <div className="rounded-card border border-line bg-surface p-5 text-sm shadow-card">
            <h2 className="mb-3 font-bold">Thanh toán</h2>
            <dl className="grid grid-cols-2 gap-y-1.5">
              <dt className="text-ink-secondary">Giá phòng</dt>
              <dd className="text-right">{vnd(b.subtotal)}</dd>
              <dt className="text-ink-secondary">Thuế & phí</dt>
              <dd className="text-right">{vnd(b.taxes)}</dd>
              <dt className="font-semibold">Tổng</dt>
              <dd className="text-right text-lg font-extrabold text-ink-brand">{vnd(b.total)}</dd>
              {b.refundAmount != null && (
                <>
                  <dt className="text-ink-success">Đã hoàn</dt>
                  <dd className="text-right font-semibold text-ink-success">{vnd(b.refundAmount)}</dd>
                </>
              )}
            </dl>
          </div>
          {b.status === "PENDING_PAYMENT" && (
            <form action={retryPayment.bind(null, b.code!)}>
              <button className="w-full rounded-control bg-accent py-3 font-semibold text-white">Thanh toán ngay</button>
            </form>
          )}
          {canCancel && (
            <form action={cancelBooking.bind(null, b.code!)}>
              <ConfirmButton
                message={
                  b.status === "CONFIRMED"
                    ? `Huỷ đơn ${b.code}? ${freeUntil && freeUntil > new Date() ? "Bạn được hoàn 100%." : "Bạn được hoàn 50%."}`
                    : `Huỷ đơn ${b.code}?`
                }
              >
                Huỷ đặt chỗ
              </ConfirmButton>
            </form>
          )}
        </aside>
      </div>
    </div>
  );
}
