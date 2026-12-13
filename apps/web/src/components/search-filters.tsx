import Link from "next/link";
import { AMENITY_LABELS, PROPERTY_TYPE_LABELS } from "@/lib/format";
import { Icon } from "./icon";

const PRICES: [string, string | undefined, string | undefined][] = [
  ["Dưới 1 triệu", undefined, "1000000"],
  ["1 – 2 triệu", "1000000", "2000000"],
  ["2 – 4 triệu", "2000000", "4000000"],
  ["Trên 4 triệu", "4000000", undefined],
];

/**
 * Figma W02 left column. Plain links/GET form: every filter state is a shareable URL, works without JavaScript and
 * is crawlable (SEO), while next/link keeps navigation client-side.
 */
export function SearchFilters({ params }: { params: URLSearchParams }) {
  const withParam = (mutate: (p: URLSearchParams) => void) => {
    const p = new URLSearchParams(params);
    mutate(p);
    p.delete("page");
    return `/search?${p}`;
  };
  const toggleMulti = (key: string, value: string) =>
    withParam((p) => {
      const values = p.getAll(key);
      p.delete(key);
      (values.includes(value) ? values.filter((v) => v !== value) : [...values, value]).forEach((v) => p.append(key, v));
    });
  const box = (on: boolean) =>
    `grid size-5 place-items-center rounded border ${on ? "border-brand bg-brand text-white" : "border-line-strong bg-surface"}`;
  const row = "flex items-center gap-2.5 py-1.5 text-sm hover:text-ink-brand";

  return (
    <aside className="flex h-fit flex-col gap-4 rounded-card border border-line bg-surface p-5">
      <div className="flex items-center justify-between">
        <h2 className="flex items-center gap-2 font-bold"><Icon name="filter" size={18} />Bộ lọc</h2>
        <Link href={withParam((p) => ["minPrice", "maxPrice", "minStars", "amenities", "types"].forEach((k) => p.delete(k)))} className="text-xs font-semibold text-ink-brand">Xoá tất cả</Link>
      </div>
      <Group title="Giá mỗi đêm">
        {PRICES.map(([label, min, max]) => {
          const on = params.get("minPrice") === (min ?? null) && params.get("maxPrice") === (max ?? null) && (min || max) !== undefined;
          return (
            <Link key={label} className={row} href={withParam((p) => {
              p.delete("minPrice"); p.delete("maxPrice");
              if (!on) { if (min) p.set("minPrice", min); if (max) p.set("maxPrice", max); }
            })}>
              <span className={`${box(on)} rounded-full`}>{on && <i className="size-2 rounded-full bg-white" />}</span>{label}
            </Link>
          );
        })}
      </Group>
      <Group title="Hạng sao">
        {[5, 4, 3].map((s) => {
          const on = params.get("minStars") === String(s);
          return (
            <Link key={s} className={row} href={withParam((p) => (on ? p.delete("minStars") : p.set("minStars", String(s))))}>
              <span className={box(on)}>{on && <Icon name="check" size={14} />}</span>
              <span className="text-rating">{"★".repeat(s)}</span> trở lên
            </Link>
          );
        })}
      </Group>
      <Group title="Loại chỗ ở">
        {Object.entries(PROPERTY_TYPE_LABELS).map(([v, l]) => {
          const on = params.getAll("types").includes(v);
          return <Link key={v} className={row} href={toggleMulti("types", v)}><span className={box(on)}>{on && <Icon name="check" size={14} />}</span>{l}</Link>;
        })}
      </Group>
      <Group title="Tiện ích">
        {Object.entries(AMENITY_LABELS).map(([v, l]) => {
          const on = params.getAll("amenities").includes(v);
          return <Link key={v} className={row} href={toggleMulti("amenities", v)}><span className={box(on)}>{on && <Icon name="check" size={14} />}</span>{l}</Link>;
        })}
      </Group>
    </aside>
  );
}

function Group({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="border-t border-line pt-3">
      <h3 className="mb-1 text-sm font-semibold">{title}</h3>
      {children}
    </div>
  );
}
