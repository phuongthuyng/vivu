import type { Metadata } from "next";
import Link from "next/link";
import { Cover } from "@/components/cover";

export const metadata: Metadata = { title: "Khám phá" };

const GUIDES = [
  { scene: "sa-pa", tag: "Cẩm nang", title: "Kinh nghiệm săn mây Sa Pa 3 ngày 2 đêm", city: "sa-pa", time: "8 phút đọc" },
  { scene: "hoi-an", tag: "Ẩm thực", title: "Ăn gì ở Hội An: 12 món nhất định phải thử", city: "hoi-an", time: "6 phút đọc" },
  { scene: "phu-quoc", tag: "Biển đảo", title: "Top 10 bãi biển đẹp nhất Phú Quốc", city: "phu-quoc", time: "5 phút đọc" },
  { scene: "da-lat", tag: "Lịch trình", title: "Đà Lạt mùa dã quỳ: lịch trình 4 ngày cho cặp đôi", city: "da-lat", time: "7 phút đọc" },
  { scene: "ha-long", tag: "Trải nghiệm", title: "Ngủ đêm trên vịnh Hạ Long: chọn du thuyền thế nào?", city: "ha-long", time: "6 phút đọc" },
  { scene: "da-nang", tag: "Gia đình", title: "Đà Nẵng cho gia đình có trẻ nhỏ: ở đâu, chơi gì", city: "da-nang", time: "9 phút đọc" },
];

/** Figma 31 · Khám phá / W08 · Cẩm nang. Editorial content linking into search (a real CMS is on the roadmap). */
export default function ExplorePage() {
  return (
    <div className="mx-auto max-w-6xl px-6 py-8">
      <h1 className="text-3xl font-extrabold">Khám phá Việt Nam</h1>
      <p className="mb-6 text-ink-secondary">Cẩm nang, lịch trình và cảm hứng cho chuyến đi tiếp theo.</p>
      <div className="grid gap-5 md:grid-cols-3">
        {GUIDES.map((g) => (
          <Link key={g.title} href={`/search?city=${g.city}`} className="group overflow-hidden rounded-card border border-line bg-surface shadow-card">
            <div className="h-48 overflow-hidden"><Cover scene={g.scene} className="transition group-hover:scale-105" /></div>
            <div className="flex flex-col gap-1 p-4">
              <span className="text-xs font-bold uppercase text-ink-brand">{g.tag} · {g.time}</span>
              <h2 className="font-bold leading-snug">{g.title}</h2>
              <span className="mt-1 text-sm font-semibold text-ink-accent">Xem chỗ ở gợi ý →</span>
            </div>
          </Link>
        ))}
      </div>
    </div>
  );
}
