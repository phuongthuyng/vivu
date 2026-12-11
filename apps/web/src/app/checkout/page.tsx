import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { api, unwrap } from "@/lib/api";
import { first, shortDate, vnd } from "@/lib/format";

export const metadata: Metadata = { title: "Thông tin đặt phòng" };

type SearchParams = Promise<Record<string, string | string[] | undefined>>;

export default function CheckoutPage({ searchParams }: { searchParams: SearchParams }) {
  return (
    <div className="mx-auto max-w-3xl px-6 py-8">
      <Suspense fallback={<div className="skeleton h-72 rounded-card" />}>
        <Summary searchParams={searchParams} />
      </Suspense>
    </div>
  );
}

async function Summary({ searchParams }: { searchParams: SearchParams }) {
  const sp = await searchParams;
  const slug = first(sp.hotel) ?? "";
  const roomTypeId = first(sp.roomTypeId);
  const checkIn = first(sp.checkIn) ?? "";
  const checkOut = first(sp.checkOut) ?? "";
  const p = await api.GET("/api/v1/catalog/properties/{slug}", { params: { path: { slug }, query: { checkIn, checkOut } } }).then(unwrap);
  const room = (p.rooms ?? []).find((r) => r.id === roomTypeId);
  const subtotal = room?.totalPrice ?? 0;
  const taxes = Math.round(subtotal * 0.1);

  return (
    <div className="rounded-card border border-line bg-surface p-6 shadow-card">
      <h1 className="text-2xl font-bold">Xác nhận đặt phòng</h1>
      <p className="mt-1 text-ink-secondary">
        {p.name} · {room?.name}
      </p>
      <dl className="mt-5 grid grid-cols-2 gap-y-2 text-sm">
        <dt className="text-ink-secondary">Ngày</dt>
        <dd className="text-right font-medium">
          {shortDate(checkIn)} – {shortDate(checkOut)}
        </dd>
        <dt className="text-ink-secondary">Giá phòng</dt>
        <dd className="text-right font-medium">{vnd(subtotal)}</dd>
        <dt className="text-ink-secondary">Thuế & phí (10%)</dt>
        <dd className="text-right font-medium">{vnd(taxes)}</dd>
        <dt className="font-semibold">Tổng cộng</dt>
        <dd className="text-right text-xl font-extrabold text-ink-brand">{vnd(subtotal + taxes)}</dd>
      </dl>
      <div className="mt-6 rounded-control bg-accent-subtle p-4 text-sm text-ink-accent">
        Bước đăng nhập, giữ phòng 15 phút và thanh toán sandbox đã có ở API (<code>POST /api/v1/bookings</code>); giao diện cho bước
        này thuộc milestone M2 trong roadmap.
      </div>
      <Link href={`/hotels/${slug}?checkIn=${checkIn}&checkOut=${checkOut}`} className="mt-4 inline-block font-semibold text-ink-brand">
        ← Quay lại chọn phòng
      </Link>
    </div>
  );
}
