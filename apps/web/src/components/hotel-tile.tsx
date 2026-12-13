import Link from "next/link";
import type { PropertyCard } from "@vivu/api-client";
import { Cover } from "./cover";
import { FavoriteButton } from "./favorite-button";
import { Icon } from "./icon";
import { vnd } from "@/lib/format";

/** Figma component "Hotel Card" (vertical, used in home rails and favourites). */
export function HotelTile({ p, href, saved, returnTo, badge }: { p: Pick<PropertyCard, "id" | "name" | "city" | "coverImage" | "starRating" | "reviewScore" | "reviewCount" | "nightlyPriceFrom">; href: string; saved: boolean; returnTo: string; badge?: string }) {
  return (
    <Link href={href} className="group overflow-hidden rounded-card border border-line bg-surface shadow-card transition hover:shadow-raised">
      <div className="relative h-44 overflow-hidden">
        <Cover scene={p.coverImage} className="transition duration-300 group-hover:scale-105" />
        {badge && <span className="absolute left-3 top-3 rounded-md bg-accent px-2 py-0.5 text-xs font-bold text-white">{badge}</span>}
        <FavoriteButton propertyId={p.id!} saved={saved} returnTo={returnTo} className="absolute right-3 top-3" />
      </div>
      <div className="flex flex-col gap-1 p-4">
        <h3 className="line-clamp-1 font-bold group-hover:text-ink-brand">{p.name}</h3>
        <p className="flex items-center gap-1 text-xs text-ink-secondary"><Icon name="pin" size={14} />{p.city}</p>
        <p className="flex items-center gap-1 text-xs text-ink-secondary">
          <Icon name="star" size={14} className="text-rating" />
          <b className="text-ink">{p.reviewScore}</b> ({(p.reviewCount ?? 0).toLocaleString("vi-VN")} đánh giá)
        </p>
        <p className="mt-1"><span className="text-lg font-extrabold text-ink-brand">{vnd(p.nightlyPriceFrom)}</span> <span className="text-xs text-ink-tertiary">/đêm</span></p>
      </div>
    </Link>
  );
}
