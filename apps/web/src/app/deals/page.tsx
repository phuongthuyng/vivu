import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { connection } from "next/server";
import { Cover } from "@/components/cover";
import { Icon } from "@/components/icon";
import { api } from "@/lib/api";
import { vnd, vnDatePlus } from "@/lib/format";

export const metadata: Metadata = { title: "Ưu đãi" };

/** Figma W14 · Ưu đãi. Vouchers come from the promotion module; codes are applied at checkout. */
export default function DealsPage() {
  return (
    <>
      <section className="bg-brand">
        <div className="mx-auto grid max-w-6xl items-center gap-8 px-6 py-12 text-white md:grid-cols-[1fr_440px]">
          <div>
            <span className="rounded-md bg-accent px-2 py-1 text-xs font-bold">Mùa lễ hội 2026</span>
            <h1 className="mt-3 text-4xl font-extrabold leading-tight">Ưu đãi cuối năm<br />giảm đến 50%</h1>
            <p className="mt-2 text-white/85">Lưu mã và nhập ở bước thanh toán — giảm ngay vào tổng tiền.</p>
          </div>
          <div className="h-56 overflow-hidden rounded-card"><Cover scene="phu-quoc" priority /></div>
        </div>
      </section>
      <div className="mx-auto max-w-6xl px-6 py-8">
        <h2 className="mb-4 text-2xl font-bold">Mã giảm giá dành cho bạn</h2>
        <Suspense fallback={<div className="skeleton h-40 rounded-card" />}>
          <Vouchers />
        </Suspense>
      </div>
    </>
  );
}

async function Vouchers() {
  await connection();
  const vouchers = (await api.GET("/api/v1/vouchers")).data ?? [];
  const search = `/search?checkIn=${vnDatePlus(14)}&checkOut=${vnDatePlus(16)}&guests=2`;
  return (
    <div className="grid gap-5 md:grid-cols-3">
      {vouchers.map((v, i) => (
        <div key={v.code} className="flex overflow-hidden rounded-card border border-line bg-surface shadow-card">
          <div className={`flex w-28 shrink-0 flex-col items-center justify-center gap-1 text-white ${["bg-accent", "bg-brand", "bg-brand-strong"][i % 3]}`}>
            <Icon name={v.product === "HOTEL" ? "bed" : "gift"} size={26} />
            <span className="text-xl font-extrabold">{v.discountType === "PERCENT" ? `-${v.discountValue}%` : `-${vnd(v.discountValue).replace(".000đ", "K")}`}</span>
          </div>
          <div className="flex flex-1 flex-col gap-1 p-4">
            <h3 className="font-semibold leading-snug">{v.title}</h3>
            <p className="text-xs text-ink-secondary">{v.description}</p>
            <div className="mt-auto flex items-center justify-between pt-2">
              <span className="rounded-md bg-surface-alt px-2 py-1 font-mono text-sm font-bold text-ink-brand">{v.code}</span>
              <Link href={search} className="text-xs font-semibold text-ink-brand">Dùng ngay →</Link>
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}
