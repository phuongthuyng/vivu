import Link from "next/link";
import { Suspense } from "react";
import { connection } from "next/server";
import { SearchForm } from "@/components/search-form";
import { Cover } from "@/components/cover";
import { api, unwrap } from "@/lib/api";
import { vnDatePlus } from "@/lib/format";

export default function HomePage() {
  return (
    <>
      <section className="bg-brand">
        <div className="mx-auto max-w-6xl px-6 pb-24 pt-16 text-white">
          <p className="mb-3 inline-block rounded-full bg-white/15 px-3 py-1 text-sm font-semibold">Mùa lễ hội 2026 · giảm đến 50%</p>
          <h1 className="max-w-2xl text-4xl font-extrabold leading-tight md:text-5xl">Đi muôn nơi, vui muôn kiểu</h1>
          <p className="mt-3 max-w-xl text-lg text-white/85">Khách sạn, resort, homestay trên khắp Việt Nam. Giá minh bạch, huỷ miễn phí ở nhiều nơi.</p>
        </div>
      </section>
      <div className="mx-auto -mt-14 max-w-6xl px-6">
        <div className="rounded-card bg-surface p-5 shadow-raised">
          <Suspense fallback={<div className="skeleton h-16 rounded-control" />}>
            <HomeSearch />
          </Suspense>
        </div>
      </div>
      <section className="mx-auto max-w-6xl px-6 py-14">
        <h2 className="mb-5 text-2xl font-bold">Điểm đến được yêu thích</h2>
        <Suspense fallback={<div className="grid gap-4 md:grid-cols-4">{[1, 2, 3, 4].map((i) => <div key={i} className="skeleton h-40 rounded-card" />)}</div>}>
          <Destinations />
        </Suspense>
      </section>
      <section className="mx-auto grid max-w-6xl gap-6 px-6 pb-16 md:grid-cols-3">
        {[
          ["Giá tốt mỗi ngày", "Giá cập nhật theo thời gian thực từ khách sạn, không phí ẩn."],
          ["Giữ phòng 15 phút", "Phòng được giữ riêng cho bạn trong lúc thanh toán."],
          ["Huỷ linh hoạt", "Nhiều chỗ ở cho huỷ miễn phí, hoàn tiền tự động."],
        ].map(([title, text]) => (
          <div key={title} className="rounded-card border border-line bg-surface p-6">
            <h3 className="font-bold">{title}</h3>
            <p className="mt-1 text-sm text-ink-secondary">{text}</p>
          </div>
        ))}
      </section>
    </>
  );
}

async function HomeSearch() {
  await connection();
  const cities = await api.GET("/api/v1/catalog/cities").then(unwrap).catch(() => []);
  return <SearchForm cities={cities} defaults={{ checkIn: vnDatePlus(14), checkOut: vnDatePlus(16), guests: "2" }} />;
}

async function Destinations() {
  await connection();
  const cities = await api.GET("/api/v1/catalog/cities").then(unwrap).catch(() => []);
  const dates = `checkIn=${vnDatePlus(14)}&checkOut=${vnDatePlus(16)}&guests=2`;
  if (cities.length === 0) {
    return <p className="text-ink-secondary">Không tải được danh sách điểm đến. Hãy kiểm tra API đang chạy.</p>;
  }
  return (
    <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
      {cities.map((c) => (
        <Link key={c.slug} href={`/search?city=${c.slug}&${dates}`} className="group overflow-hidden rounded-card">
          <div className="relative h-40">
            <Cover scene={c.slug} className="absolute inset-0 transition group-hover:scale-105" />
            <div className="absolute inset-x-0 bottom-0 p-4 text-white">
              <div className="text-lg font-bold">{c.name}</div>
              <div className="text-xs text-white/80">{c.region}</div>
            </div>
          </div>
        </Link>
      ))}
    </div>
  );
}
