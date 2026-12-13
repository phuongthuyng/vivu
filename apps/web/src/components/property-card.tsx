import Link from "next/link";
import type { PropertyCard as Card } from "@vivu/api-client";
import { Cover } from "./cover";
import { FavoriteButton } from "./favorite-button";
import { Icon } from "./icon";
import { AMENITY_LABELS, PROPERTY_TYPE_LABELS, vnd } from "@/lib/format";

export function PropertyCard({ p, query, nights, saved = false, returnTo = "/search" }: { p: Card; query: string; nights?: number | null; saved?: boolean; returnTo?: string }) {
  return (
    <Link
      href={`/hotels/${p.slug}?${query}`}
      className="group grid overflow-hidden rounded-card border border-line bg-surface shadow-card transition hover:shadow-raised md:grid-cols-[280px_1fr_200px]"
    >
      <div className="relative h-48 overflow-hidden md:h-full">
        <Cover scene={p.coverImage} className="transition duration-300 group-hover:scale-105" />
        <FavoriteButton propertyId={p.id!} saved={saved} returnTo={returnTo} className="absolute right-3 top-3" />
      </div>
      <div className="flex flex-col gap-2 p-5">
        <div className="flex items-center gap-2 text-xs font-semibold">
          <span className="rounded bg-brand-subtle px-2 py-0.5 text-ink-brand">{PROPERTY_TYPE_LABELS[p.propertyType ?? ""] ?? p.propertyType}</span>
          {p.starRating ? <span className="text-rating">{"★".repeat(p.starRating)}</span> : null}
        </div>
        <h3 className="text-lg font-bold group-hover:text-ink-brand">{p.name}</h3>
        <p className="flex items-center gap-1 text-sm text-ink-secondary"><Icon name="pin" size={16} />{p.address}</p>
        <div className="mt-1 flex flex-wrap gap-1.5">
          {(p.amenities ?? []).slice(0, 4).map((a) => (
            <span key={a} className="rounded-full bg-surface-alt px-2.5 py-1 text-xs text-ink-secondary">
              {AMENITY_LABELS[a] ?? a}
            </span>
          ))}
        </div>
        {p.freeCancellation && <p className="mt-auto flex items-center gap-1 text-sm font-medium text-ink-success"><Icon name="check" size={16} />Huỷ miễn phí</p>}
      </div>
      <div className="flex flex-col items-end justify-between gap-3 border-t border-line p-5 md:border-l md:border-t-0">
        <div className="flex items-center gap-2">
          <div className="text-right text-xs text-ink-secondary">
            <div className="font-semibold text-ink">{scoreLabel(p.reviewScore)}</div>
            {(p.reviewCount ?? 0).toLocaleString("vi-VN")} đánh giá
          </div>
          <span className="rounded-lg bg-brand px-2 py-1 text-sm font-bold text-white">{p.reviewScore ?? "–"}</span>
        </div>
        <div className="text-right">
          <div className="text-xs text-ink-tertiary">{nights ? `Giá mỗi đêm` : "Giá từ"}</div>
          <div className="text-2xl font-extrabold text-ink-brand">{vnd(p.nightlyPriceFrom)}</div>
          {p.totalPrice != null && nights ? (
            <div className="text-xs text-ink-secondary">
              {vnd(p.totalPrice)} cho {nights} đêm
            </div>
          ) : null}
        </div>
      </div>
    </Link>
  );
}

function scoreLabel(score?: number | null) {
  if (score == null) return "Chưa có điểm";
  if (score >= 4.7) return "Tuyệt vời";
  if (score >= 4.3) return "Rất tốt";
  return "Tốt";
}
