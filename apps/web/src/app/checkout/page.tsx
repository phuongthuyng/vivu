import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { CheckoutForm } from "@/components/checkout-form";
import { Cover } from "@/components/cover";
import { api, unwrap } from "@/lib/api";
import { first, shortDate, vnd } from "@/lib/format";
import { getSession, requireAccessToken } from "@/lib/session";

export const metadata: Metadata = { title: "Thông tin đặt phòng" };

type SearchParams = Promise<Record<string, string | string[] | undefined>>;

export default function CheckoutPage({ searchParams }: { searchParams: SearchParams }) {
  return (
    <div className="mx-auto max-w-6xl px-6 py-8">
      <Suspense fallback={<div className="skeleton h-96 rounded-card" />}>
        <Checkout searchParams={searchParams} />
      </Suspense>
    </div>
  );
}

async function Checkout({ searchParams }: { searchParams: SearchParams }) {
  const sp = await searchParams;
  const slug = first(sp.hotel) ?? "";
  const roomTypeId = first(sp.roomTypeId) ?? "";
  const checkIn = first(sp.checkIn) ?? "";
  const checkOut = first(sp.checkOut) ?? "";
  const guests = first(sp.guests) ?? "2";
  const returnTo = `/checkout?${new URLSearchParams({ hotel: slug, roomTypeId, checkIn, checkOut, guests })}`;

  await requireAccessToken(returnTo);
  const { user } = await getSession();
  const p = await api.GET("/api/v1/catalog/properties/{slug}", { params: { path: { slug }, query: { checkIn, checkOut } } }).then(unwrap);
  const room = (p.rooms ?? []).find((r) => r.id === roomTypeId);
  const subtotal = room?.totalPrice ?? 0;
  const taxes = Math.round(subtotal * 0.1);

  return (
    <div className="grid gap-6 md:grid-cols-[1fr_380px]">
      <section className="rounded-card border border-line bg-surface p-6 shadow-card">
        <h1 className="mb-1 text-2xl font-bold">Thông tin đặt phòng</h1>
        <p className="mb-6 text-sm text-ink-secondary">Kiểm tra thông tin người nhận phòng trước khi thanh toán.</p>
        {room?.available ? (
          <CheckoutForm
            total={vnd(subtotal + taxes)}
            guest={{ fullName: user?.name ?? "", email: user?.email ?? "" }}
            hidden={{ idempotencyKey: crypto.randomUUID(), roomTypeId, checkIn, checkOut, guests, rooms: "1", returnTo }}
          />
        ) : (
          <div className="rounded-control bg-danger-subtle p-4 text-ink-danger">
            Loại phòng này vừa hết chỗ cho ngày bạn chọn.{" "}
            <Link href={`/hotels/${slug}?checkIn=${checkIn}&checkOut=${checkOut}`} className="font-semibold underline">
              Chọn phòng khác
            </Link>
          </div>
        )}
      </section>
      <aside className="h-fit overflow-hidden rounded-card border border-line bg-surface shadow-card">
        <Cover scene={p.coverImage} className="h-36" />
        <div className="flex flex-col gap-3 p-5 text-sm">
          <div>
            <h2 className="text-lg font-bold">{p.name}</h2>
            <p className="text-ink-secondary">{room?.name}</p>
          </div>
          <dl className="grid grid-cols-2 gap-y-2">
            <dt className="text-ink-secondary">Nhận – trả phòng</dt>
            <dd className="text-right font-medium">
              {shortDate(checkIn)} – {shortDate(checkOut)}
            </dd>
            <dt className="text-ink-secondary">Khách</dt>
            <dd className="text-right font-medium">{guests} người lớn · 1 phòng</dd>
            <dt className="text-ink-secondary">Giá phòng</dt>
            <dd className="text-right font-medium">{vnd(subtotal)}</dd>
            <dt className="text-ink-secondary">Thuế & phí (10%)</dt>
            <dd className="text-right font-medium">{vnd(taxes)}</dd>
            <dt className="border-t border-line pt-2 font-semibold">Tổng cộng</dt>
            <dd className="border-t border-line pt-2 text-right text-xl font-extrabold text-ink-brand">{vnd(subtotal + taxes)}</dd>
          </dl>
          <p className="text-ink-success">✓ Huỷ miễn phí đến {p.freeCancellationHours} giờ trước giờ nhận phòng</p>
        </div>
      </aside>
    </div>
  );
}
