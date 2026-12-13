import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { PropertyCard } from "@/components/property-card";
import { SearchFilters } from "@/components/search-filters";
import { favoriteIds } from "@/lib/favorites";
import { SearchForm } from "@/components/search-form";
import { api, ApiError, unwrap } from "@/lib/api";
import { first, shortDate, vnDatePlus } from "@/lib/format";

export const metadata: Metadata = { title: "Kết quả tìm kiếm" };

type SearchParams = Promise<Record<string, string | string[] | undefined>>;

const SORTS = [
  ["RECOMMENDED", "Phù hợp nhất"],
  ["PRICE_ASC", "Giá thấp nhất"],
  ["RATING", "Đánh giá cao"],
] as const;

export default function SearchPage({ searchParams }: { searchParams: SearchParams }) {
  return (
    <div className="mx-auto max-w-6xl px-6 py-6">
      <Suspense fallback={<ResultsSkeleton />}>
        <Results searchParams={searchParams} />
      </Suspense>
    </div>
  );
}

async function Results({ searchParams }: { searchParams: SearchParams }) {
  const sp = await searchParams;
  const city = first(sp.city) || undefined;
  const checkIn = first(sp.checkIn) || vnDatePlus(14);
  const checkOut = first(sp.checkOut) || vnDatePlus(16);
  const guests = first(sp.guests) || "2";
  const sort = (first(sp.sort) as (typeof SORTS)[number][0]) || "RECOMMENDED";

  const list = (k: string) => (Array.isArray(sp[k]) ? (sp[k] as string[]) : sp[k] ? [sp[k] as string] : []);
  const num = (k: string) => (first(sp[k]) ? Number(first(sp[k])) : undefined);
  const filters = { minPrice: num("minPrice"), maxPrice: num("maxPrice"), minStars: num("minStars"), amenities: list("amenities"), types: list("types") };
  const [cities, saved, result] = await Promise.all([
    api.GET("/api/v1/catalog/cities").then(unwrap).catch(() => []),
    favoriteIds(),
    api
      .GET("/api/v1/catalog/properties", { params: { query: { city, checkIn, checkOut, guests: Number(guests), sort, ...filters } } })
      .then(unwrap)
      .catch((e: unknown) => (e instanceof ApiError ? e : new ApiError({ status: 503, code: "API_UNAVAILABLE", detail: "Không kết nối được máy chủ" }))),
  ]);

  const base = new URLSearchParams({ ...(city ? { city } : {}), checkIn, checkOut, guests });
  const current = new URLSearchParams(base);
  if (sort !== "RECOMMENDED") current.set("sort", sort);
  Object.entries(filters).forEach(([k, v]) => (Array.isArray(v) ? v.forEach((x) => current.append(k, x)) : v != null && current.set(k, String(v))));
  const cityName = cities.find((c) => c.slug === city)?.name ?? "mọi điểm đến";

  return (
    <>
      <div className="mb-6 rounded-card bg-surface p-4 shadow-card">
        <SearchForm cities={cities} defaults={{ city, checkIn, checkOut, guests }} compact />
      </div>
      {result instanceof ApiError ? (
        <div className="rounded-card border border-line bg-danger-subtle p-6 text-ink-danger">{result.message}</div>
      ) : (
        <>
          <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
            <div>
              <h1 className="text-2xl font-bold">Chỗ ở tại {cityName}</h1>
              <p className="text-sm text-ink-secondary">
                {shortDate(checkIn)} – {shortDate(checkOut)} · {guests} khách · {result.total} chỗ ở còn phòng
              </p>
            </div>
            <div className="flex gap-2">
              {SORTS.map(([value, label]) => (
                <Link
                  key={value}
                  href={`/search?${(() => { const p = new URLSearchParams(current); p.set("sort", value); return p; })()}`}
                  className={`rounded-control border px-3 py-2 text-sm font-medium ${sort === value ? "border-brand bg-brand text-white" : "border-line bg-surface"}`}
                >
                  {label}
                </Link>
              ))}
            </div>
          </div>
          <div className="grid gap-6 md:grid-cols-[260px_1fr]">
          <SearchFilters params={current} />
          <div>
          {(result.items ?? []).length === 0 ? (
            <div className="rounded-card border border-dashed border-line-strong bg-surface p-10 text-center">
              <p className="text-lg font-semibold">Không còn phòng phù hợp</p>
              <p className="text-ink-secondary">Thử đổi ngày hoặc chọn điểm đến khác nhé.</p>
            </div>
          ) : (
            <div className="flex flex-col gap-4">
              {(result.items ?? []).map((p) => (
                <PropertyCard key={p.id} p={p} query={base.toString()} nights={result.nights} saved={saved.has(p.id!)} returnTo={`/search?${current}`} />
              ))}
            </div>
          )}
          </div>
          </div>
        </>
      )}
    </>
  );
}

function ResultsSkeleton() {
  return (
    <div className="flex flex-col gap-4">
      <div className="skeleton h-20 rounded-card" />
      {[1, 2, 3].map((i) => (
        <div key={i} className="skeleton h-48 rounded-card" />
      ))}
    </div>
  );
}
