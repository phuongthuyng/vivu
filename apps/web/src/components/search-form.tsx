import Form from "next/form";
import type { CityResponse } from "@vivu/api-client";

type Props = {
  cities: CityResponse[];
  defaults: { city?: string; checkIn: string; checkOut: string; guests: string };
  compact?: boolean;
};

/** Plain GET form: works without JavaScript, and next/form makes it a client-side navigation when JS is on. */
export function SearchForm({ cities, defaults, compact }: Props) {
  const field = "flex flex-col gap-1 rounded-control border border-line bg-surface px-4 py-2.5 focus-within:border-brand";
  const label = "text-xs font-medium text-ink-secondary";
  const input = "bg-transparent text-[15px] font-semibold outline-none";
  return (
    <Form action="/search" className={`grid gap-3 ${compact ? "md:grid-cols-[2fr_1fr_1fr_1fr_auto]" : "md:grid-cols-[2fr_1fr_1fr_1fr_auto]"}`}>
      <label className={field}>
        <span className={label}>Điểm đến</span>
        <select name="city" defaultValue={defaults.city ?? ""} className={input}>
          <option value="">Tất cả điểm đến</option>
          {cities.map((c) => (
            <option key={c.slug} value={c.slug}>
              {c.name}
            </option>
          ))}
        </select>
      </label>
      <label className={field}>
        <span className={label}>Nhận phòng</span>
        <input type="date" name="checkIn" required defaultValue={defaults.checkIn} className={input} />
      </label>
      <label className={field}>
        <span className={label}>Trả phòng</span>
        <input type="date" name="checkOut" required defaultValue={defaults.checkOut} className={input} />
      </label>
      <label className={field}>
        <span className={label}>Số khách</span>
        <select name="guests" defaultValue={defaults.guests} className={input}>
          {[1, 2, 3, 4, 5, 6].map((n) => (
            <option key={n} value={n}>
              {n} người lớn
            </option>
          ))}
        </select>
      </label>
      <button type="submit" className="rounded-control bg-brand px-8 py-3 text-base font-semibold text-white transition hover:bg-brand-strong">
        Tìm kiếm
      </button>
    </Form>
  );
}
