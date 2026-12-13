import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { Cover } from "@/components/cover";
import { FavoriteButton } from "@/components/favorite-button";
import { Icon } from "@/components/icon";
import { favoriteIds } from "@/lib/favorites";
import type { IconName } from "@vivu/design-tokens/icons";
import { api, ApiError, unwrap } from "@/lib/api";
import { AMENITY_LABELS, first, PROPERTY_TYPE_LABELS, shortDate, vnd, vnDatePlus } from "@/lib/format";

const AMENITY_ICONS: Record<string, IconName> = { WIFI: "wifi", POOL: "pool", BREAKFAST: "coffee", AIRPORT_SHUTTLE: "bus", SPA: "sun", AIR_CONDITIONING: "sun" };

type Props = {
  params: Promise<{ slug: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

export default function HotelPage(props: Props) {
  return (
    <div className="mx-auto max-w-6xl px-6 py-6">
      <Suspense fallback={<div className="skeleton h-96 rounded-card" />}>
        <HotelDetail {...props} />
      </Suspense>
    </div>
  );
}

async function HotelDetail({ params, searchParams }: Props) {
  const [{ slug }, sp] = await Promise.all([params, searchParams]);
  const checkIn = first(sp.checkIn) || vnDatePlus(14);
  const checkOut = first(sp.checkOut) || vnDatePlus(16);
  const guests = first(sp.guests) || "2";

  const saved = await favoriteIds();
  let p;
  try {
    p = await api.GET("/api/v1/catalog/properties/{slug}", { params: { path: { slug }, query: { checkIn, checkOut } } }).then(unwrap);
  } catch (e) {
    if (e instanceof ApiError && e.problem.status === 404) notFound();
    throw e;
  }

  return (
    <article className="flex flex-col gap-6">
      <nav className="text-sm text-ink-secondary">
        <Link href={`/search?city=${p.citySlug}&checkIn=${checkIn}&checkOut=${checkOut}&guests=${guests}`} className="text-ink-brand">
          {p.city}
        </Link>{" "}
        › {p.name}
      </nav>
      <header className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 text-sm font-semibold">
            <span className="rounded bg-brand-subtle px-2 py-0.5 text-ink-brand">{PROPERTY_TYPE_LABELS[p.propertyType ?? ""] ?? p.propertyType}</span>
            {p.starRating ? <span className="text-rating">{"★".repeat(p.starRating)}</span> : null}
          </div>
          <h1 className="mt-1 text-3xl font-extrabold">{p.name}</h1>
          <p className="mt-1 flex items-center gap-1 text-ink-secondary"><Icon name="pin" size={18} className="text-ink-brand" />{p.address}</p>
        </div>
        <div className="flex items-center gap-3 rounded-card border border-line bg-surface px-4 py-3">
          <span className="rounded-lg bg-brand px-2.5 py-1.5 text-lg font-bold text-white">{p.reviewScore ?? "–"}</span>
          <div className="text-sm">
            <div className="font-semibold">Tuyệt vời</div>
            <div className="text-ink-secondary">{(p.reviewCount ?? 0).toLocaleString("vi-VN")} đánh giá</div>
          </div>
        </div>
      </header>

      <div className="relative grid h-96 grid-cols-4 grid-rows-2 gap-2 overflow-hidden rounded-card">
        <div className="col-span-2 row-span-2 overflow-hidden"><Cover scene={p.coverImage} label={p.name} priority /></div>
        <div className="overflow-hidden"><Cover scene="hotel-room" /></div>
        <div className="overflow-hidden"><Cover scene="resort-pool" /></div>
        <div className="overflow-hidden"><Cover scene={p.citySlug} /></div>
        <div className="relative overflow-hidden">
          <Cover scene="hotel-room" />
          <span className="absolute bottom-3 right-3 rounded-full bg-ink/70 px-3 py-1 text-xs font-semibold text-white">Xem 24 ảnh</span>
        </div>
        <FavoriteButton propertyId={p.id!} saved={saved.has(p.id!)} returnTo={`/hotels/${p.slug}`} className="absolute right-4 top-4" />
      </div>

      <section className="grid gap-6 md:grid-cols-[1fr_320px]">
        <div className="rounded-card border border-line bg-surface p-6">
          <h2 className="mb-2 text-xl font-bold">Giới thiệu</h2>
          <p className="text-ink-secondary">{p.description}</p>
          <h3 className="mb-2 mt-5 font-semibold">Tiện ích</h3>
          <div className="flex flex-wrap gap-2">
            {(p.amenities ?? []).map((a) => (
              <span key={a} className="flex items-center gap-2 rounded-control bg-surface-alt px-3 py-2 text-sm">
                <Icon name={AMENITY_ICONS[a] ?? "check"} size={18} className="text-ink-brand" />
                {AMENITY_LABELS[a] ?? a}
              </span>
            ))}
          </div>
        </div>
        <aside className="rounded-card border border-line bg-surface p-6 text-sm">
          <h2 className="mb-3 text-base font-bold">Chính sách</h2>
          <p>Nhận phòng từ {p.checkInTime?.slice(0, 5)} · Trả phòng trước {p.checkOutTime?.slice(0, 5)}</p>
          <p className="mt-2 text-ink-success">Huỷ miễn phí đến {p.freeCancellationHours} giờ trước giờ nhận phòng</p>
          <p className="mt-2 text-ink-secondary">Sau thời hạn trên hoàn 50%. Không thể huỷ online từ ngày nhận phòng.</p>
        </aside>
      </section>

      <section>
        <h2 className="mb-3 text-xl font-bold">
          Chọn phòng · {shortDate(checkIn)} – {shortDate(checkOut)}
        </h2>
        <div className="overflow-hidden rounded-card border border-line bg-surface">
          {(p.rooms ?? []).map((r) => (
            <div key={r.id} className="grid items-center gap-4 border-b border-line p-5 last:border-0 md:grid-cols-[1fr_160px_200px]">
              <div>
                <h3 className="text-lg font-semibold">{r.name}</h3>
                <p className="text-sm text-ink-secondary">
                  {r.sizeM2} m² · {r.bedType} · tối đa {r.maxOccupancy} khách
                </p>
                {r.breakfastIncluded && <p className="mt-1 text-sm text-ink-success">✓ Bao gồm bữa sáng</p>}
              </div>
              <div className="text-sm">
                {r.available ? (
                  <span className={r.availableRooms != null && r.availableRooms <= 3 ? "font-semibold text-ink-accent" : "text-ink-secondary"}>
                    Còn {r.availableRooms} phòng
                  </span>
                ) : (
                  <span className="font-semibold text-ink-danger">Hết phòng</span>
                )}
              </div>
              <div className="flex flex-col items-end gap-2">
                <div className="text-right">
                  <div className="text-xl font-extrabold text-ink-brand">{vnd(r.nightlyPrice ?? r.basePrice)}</div>
                  <div className="text-xs text-ink-tertiary">/đêm · tổng {vnd(r.totalPrice)}</div>
                </div>
                {r.available ? (
                  <Link
                    href={`/checkout?hotel=${p.slug}&roomTypeId=${r.id}&checkIn=${checkIn}&checkOut=${checkOut}&guests=${guests}`}
                    className="rounded-control bg-brand px-5 py-2 font-semibold text-white hover:bg-brand-strong"
                  >
                    Đặt ngay
                  </Link>
                ) : null}
              </div>
            </div>
          ))}
        </div>
      </section>
    </article>
  );
}
