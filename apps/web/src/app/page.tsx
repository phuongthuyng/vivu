import Link from "next/link";
import { Suspense } from "react";
import { connection } from "next/server";
import { Cover } from "@/components/cover";
import { HotelTile } from "@/components/hotel-tile";
import { Icon } from "@/components/icon";
import { SearchForm } from "@/components/search-form";
import { api, unwrap } from "@/lib/api";
import { favoriteIds } from "@/lib/favorites";
import { vnDatePlus } from "@/lib/format";
import type { IconName } from "@vivu/design-tokens/icons";

/** Figma W01 · Trang chủ. */
export default function HomePage() {
  return (
    <>
      <section className="relative isolate overflow-hidden">
        <Cover scene="ha-long" priority className="absolute inset-0 -z-10 scale-110 object-[50%_70%]" />
        <div className="absolute inset-0 -z-10 bg-gradient-to-b from-brand-strong/80 via-brand/40 to-transparent" />
        <div className="mx-auto max-w-6xl px-6 pb-40 pt-16 text-white">
          <h1 className="max-w-xl text-5xl font-extrabold leading-tight drop-shadow">Đi muôn nơi,<br />vui muôn kiểu</h1>
          <p className="mt-4 max-w-lg text-lg text-white/90">Khách sạn, vé máy bay, xe khách, tàu hoả — giá tốt mỗi ngày, thanh toán MoMo, ZaloPay, VNPay.</p>
        </div>
      </section>
      <div className="relative z-10 mx-auto -mt-28 max-w-6xl px-6">
        <div className="rounded-card bg-surface p-5 shadow-raised">
          <div className="mb-4 flex gap-1 border-b border-line text-sm font-semibold">
            {([["bed", "Khách sạn", "/"], ["plane", "Vé máy bay", "/flights"], ["bus", "Xe khách", "/bus"], ["train", "Tàu hoả", "/train"], ["compass", "Tour & vui chơi", "/explore"]] as [IconName, string, string][]).map(([icon, label, href], i) => (
              <Link key={label} href={href} className={`flex items-center gap-2 border-b-2 px-4 py-3 ${i === 0 ? "border-brand text-ink-brand" : "border-transparent text-ink-secondary hover:text-ink"}`}>
                <Icon name={icon} size={18} />{label}
              </Link>
            ))}
          </div>
          <Suspense fallback={<div className="skeleton h-16 rounded-control" />}>
            <HomeSearch />
          </Suspense>
        </div>
        <div className="mt-6 grid grid-cols-2 gap-4 md:grid-cols-4">
          {([["wallet", "Giá tốt mỗi ngày", "Cam kết hoàn tiền chênh lệch nếu thấy rẻ hơn"], ["shield", "Thanh toán nội địa", "MoMo, ZaloPay, VNPay, thẻ ATM"], ["check", "Hoàn huỷ linh hoạt", "Hàng nghìn chỗ ở cho huỷ miễn phí"], ["headset", "Hỗ trợ 24/7", "Tiếng Việt, mọi lúc bạn cần"]] as [IconName, string, string][]).map(([icon, title, text]) => (
            <div key={title} className="flex items-start gap-3 rounded-card border border-line bg-surface p-4">
              <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-brand-subtle text-ink-brand"><Icon name={icon} /></span>
              <div><p className="text-sm font-bold">{title}</p><p className="text-xs text-ink-secondary">{text}</p></div>
            </div>
          ))}
        </div>
      </div>

      <Section title="Ưu đãi nổi bật" more={["Xem tất cả ưu đãi", "/deals"]}>
        <Suspense fallback={<Skeletons n={3} h="h-36" />}><Deals /></Suspense>
      </Section>
      <Section title="Điểm đến nổi bật trong nước" more={["Khám phá thêm", "/explore"]}>
        <Suspense fallback={<Skeletons n={4} h="h-48" />}><Destinations /></Suspense>
      </Section>
      <Section title="Ưu đãi khách sạn hôm nay 🔥" more={["Xem tất cả", "/search?sort=RATING"]}>
        <Suspense fallback={<Skeletons n={4} h="h-72" />}><HotelDeals /></Suspense>
      </Section>
      <Section title="Chặng bay & tuyến xe giá tốt">
        <div className="grid gap-3 md:grid-cols-3">
          {([["plane", "Hà Nội → TP. Hồ Chí Minh", "/flights?from=HAN&to=SGN"], ["plane", "TP.HCM → Phú Quốc", "/flights?from=SGN&to=PQC"], ["plane", "Hà Nội → Đà Nẵng", "/flights?from=HAN&to=DAD"], ["bus", "TP.HCM → Đà Lạt", "/bus?route=ho-chi-minh%3Ada-lat"], ["bus", "Hà Nội → Sa Pa", "/bus?route=ha-noi%3Asa-pa"], ["train", "Sài Gòn → Nha Trang", "/train?route=ho-chi-minh%3Anha-trang"]] as [IconName, string, string][]).map(([icon, label, href]) => (
            <Link key={label} href={href} className="flex items-center gap-3 rounded-card border border-line bg-surface p-4 hover:border-brand">
              <span className="grid size-9 place-items-center rounded-lg bg-brand-subtle text-ink-brand"><Icon name={icon} size={18} /></span>
              <span className="flex-1 text-sm font-semibold">{label}</span>
              <Icon name="chevron-right" size={18} className="text-ink-tertiary" />
            </Link>
          ))}
        </div>
      </Section>
      <Section title="Cẩm nang du lịch" more={["Đọc thêm", "/explore"]}>
        <div className="grid gap-5 md:grid-cols-3">
          {[["sa-pa", "Cẩm nang", "Kinh nghiệm săn mây Sa Pa từ A đến Z cho chuyến 3 ngày 2 đêm"], ["hoi-an", "Ẩm thực", "Ăn gì ở Hội An: 12 món nhất định phải thử"], ["phu-quoc", "Biển đảo", "Top 10 bãi biển đẹp nhất Phú Quốc"]].map(([scene, tag, title]) => (
            <Link key={title} href="/explore" className="group overflow-hidden rounded-card border border-line bg-surface">
              <div className="h-44 overflow-hidden"><Cover scene={scene} className="transition group-hover:scale-105" /></div>
              <div className="p-4"><span className="text-xs font-bold uppercase text-ink-brand">{tag}</span><h3 className="mt-1 font-bold leading-snug">{title}</h3></div>
            </Link>
          ))}
        </div>
      </Section>
      <section className="mx-auto max-w-6xl px-6 pb-16">
        <div className="flex flex-col items-start gap-4 rounded-card bg-gradient-to-r from-brand-strong to-brand p-10 text-white md:flex-row md:items-center">
          <div className="flex-1">
            <h2 className="text-3xl font-extrabold">Tải app Vivu — giảm thêm 10% cho đơn đầu tiên</h2>
            <p className="mt-2 text-white/85">Nhận ưu đãi chỉ có trên app, quản lý vé và nhận thông báo ngay trên điện thoại.</p>
          </div>
          <div className="flex gap-3">
            {["App Store", "Google Play"].map((s) => <span key={s} className="rounded-control bg-ink px-4 py-2 text-sm font-semibold">{s}</span>)}
          </div>
        </div>
      </section>
    </>
  );
}

function Section({ title, more, children }: { title: string; more?: [string, string]; children: React.ReactNode }) {
  return (
    <section className="mx-auto max-w-6xl px-6 py-8">
      <div className="mb-5 flex items-end justify-between">
        <h2 className="text-2xl font-bold">{title}</h2>
        {more && <Link href={more[1]} className="text-sm font-semibold text-ink-brand">{more[0]} →</Link>}
      </div>
      {children}
    </section>
  );
}

function Skeletons({ n, h }: { n: number; h: string }) {
  return <div className="grid gap-5 md:grid-cols-4">{Array.from({ length: n }, (_, i) => <div key={i} className={`skeleton rounded-card ${h}`} />)}</div>;
}

async function HomeSearch() {
  await connection();
  const cities = await api.GET("/api/v1/catalog/cities").then(unwrap).catch(() => []);
  return <SearchForm cities={cities} defaults={{ checkIn: vnDatePlus(14), checkOut: vnDatePlus(16), guests: "2" }} />;
}

const PROMO_STYLES = ["from-brand-strong to-brand", "from-[#E8620A] to-accent", "from-[#1E4FD8] to-[#3B82F6]"];

async function Deals() {
  await connection();
  const vouchers = (await api.GET("/api/v1/vouchers")).data ?? [];
  return (
    <div className="grid gap-5 md:grid-cols-3">
      {vouchers.slice(0, 3).map((v, i) => (
        <Link key={v.code} href="/deals" className={`flex min-h-36 flex-col justify-between rounded-card bg-gradient-to-br p-5 text-white ${PROMO_STYLES[i % 3]}`}>
          <div>
            <p className="text-xs font-semibold uppercase tracking-wide text-white/80">{v.product === "HOTEL" ? "Khách sạn" : "Mọi dịch vụ"}</p>
            <h3 className="mt-1 text-xl font-extrabold leading-snug">{v.title}</h3>
            <p className="text-sm text-white/85">{v.description}</p>
          </div>
          <span className="mt-3 w-fit rounded-md bg-white/20 px-2 py-1 font-mono text-sm font-bold">Mã: {v.code}</span>
        </Link>
      ))}
    </div>
  );
}

async function Destinations() {
  await connection();
  const cities = await api.GET("/api/v1/catalog/cities").then(unwrap).catch(() => []);
  const dates = `checkIn=${vnDatePlus(14)}&checkOut=${vnDatePlus(16)}&guests=2`;
  const featured = ["da-lat", "phu-quoc", "hoi-an", "sa-pa", "ha-long"].map((s) => cities.find((c) => c.slug === s)).filter(Boolean) as typeof cities;
  return (
    <div className="grid h-[420px] grid-cols-4 grid-rows-2 gap-4">
      {featured.map((c, i) => (
        <Link key={c.slug} href={`/search?city=${c.slug}&${dates}`} className={`group relative overflow-hidden rounded-card ${i === 0 ? "col-span-2 row-span-2" : ""}`}>
          <Cover scene={c.slug} className="absolute inset-0 transition duration-300 group-hover:scale-105" />
          <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-ink/60 to-transparent p-4 text-white">
            <div className={`${i === 0 ? "text-2xl" : "text-lg"} font-bold`}>{c.name}</div>
            <div className="text-xs text-white/85">{c.region}</div>
          </div>
        </Link>
      ))}
    </div>
  );
}

async function HotelDeals() {
  await connection();
  const checkIn = vnDatePlus(14);
  const checkOut = vnDatePlus(16);
  const [result, saved] = await Promise.all([
    api.GET("/api/v1/catalog/properties", { params: { query: { checkIn, checkOut, guests: 2, sort: "RATING", size: 4 } } }).then(unwrap).catch(() => null),
    favoriteIds(),
  ]);
  const items = result?.items ?? [];
  return (
    <div className="grid gap-5 md:grid-cols-4">
      {items.map((p, i) => (
        <HotelTile key={p.id} p={p} saved={saved.has(p.id!)} returnTo="/" badge={["-25%", "-18%", "-30%", "-15%"][i]}
          href={`/hotels/${p.slug}?checkIn=${checkIn}&checkOut=${checkOut}&guests=2`} />
      ))}
      {items.length === 0 && <p className="text-ink-secondary">Không tải được dữ liệu. Hãy kiểm tra API đang chạy.</p>}
      <p className="col-span-full text-xs text-ink-tertiary">Giá đã gồm thuế phí, cho 1 đêm, ngày {checkIn.slice(8)}/{checkIn.slice(5, 7)}.</p>
    </div>
  );
}
