import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { HotelTile } from "@/components/hotel-tile";
import { authedApi } from "@/lib/api";
import { vnDatePlus } from "@/lib/format";
import { requireAccessToken } from "@/lib/session";

export const metadata: Metadata = { title: "Đã lưu" };

/** Figma W16 · Yêu thích. */
export default function FavoritesPage() {
  return (
    <div className="mx-auto max-w-6xl px-6 py-8">
      <h1 className="mb-5 text-2xl font-bold">Đã lưu</h1>
      <Suspense fallback={<div className="skeleton h-72 rounded-card" />}>
        <Saved />
      </Suspense>
    </div>
  );
}

async function Saved() {
  const token = await requireAccessToken("/favorites");
  const items = (await authedApi(token).GET("/api/v1/favorites")).data ?? [];
  const dates = `checkIn=${vnDatePlus(14)}&checkOut=${vnDatePlus(16)}&guests=2`;
  if (items.length === 0) {
    return (
      <div className="rounded-card border border-dashed border-line-strong bg-surface p-10 text-center">
        <p className="text-lg font-semibold">Chưa có chỗ ở nào được lưu</p>
        <p className="text-ink-secondary">Bấm biểu tượng trái tim trên khách sạn để lưu lại xem sau.</p>
        <Link href="/" className="mt-3 inline-block font-semibold text-ink-brand">Khám phá ngay →</Link>
      </div>
    );
  }
  return (
    <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
      {items.map((p) => (
        <HotelTile key={p.id} saved returnTo="/favorites" href={`/hotels/${p.slug}?${dates}`}
          p={{ id: p.id, name: p.name, city: p.city, coverImage: p.coverImage, starRating: p.starRating, reviewScore: p.reviewScore, reviewCount: p.reviewCount, nightlyPriceFrom: p.priceFrom }} />
      ))}
    </div>
  );
}
