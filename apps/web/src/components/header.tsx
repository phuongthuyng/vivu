import Link from "next/link";
import { Suspense } from "react";
import { logout } from "@/app/actions/auth";
import { getSession } from "@/lib/session";
import { Icon } from "./icon";
import type { IconName } from "@vivu/design-tokens/icons";

const NAV: { label: string; href: string; icon: IconName }[] = [
  { label: "Khách sạn", href: "/", icon: "bed" },
  { label: "Vé máy bay", href: "/flights", icon: "plane" },
  { label: "Xe khách", href: "/bus", icon: "bus" },
  { label: "Tàu hoả", href: "/train", icon: "train" },
  { label: "Khám phá", href: "/explore", icon: "compass" },
];

export function Logo({ inverse = false }: { inverse?: boolean }) {
  return (
    <Link href="/" aria-label="Vivu – trang chủ" className="shrink-0">
      {/* eslint-disable-next-line @next/next/no-img-element -- brand mark exported from Figma */}
      <img src={inverse ? "/brand/logo-horizontal-inverse.png" : "/brand/logo-horizontal.png"} alt="Vivu" className="h-8 w-auto" />
    </Link>
  );
}

/** Figma component "Web Header" (Guest / Logged in). */
export function Header() {
  return (
    <header className="sticky top-0 z-30 border-b border-line bg-surface/95 backdrop-blur">
      <div className="mx-auto flex h-[72px] max-w-6xl items-center gap-8 px-6">
        <Logo />
        <nav className="hidden items-center gap-1 whitespace-nowrap text-sm font-semibold lg:flex">
          {NAV.map((item) => (
            <Link key={item.href} href={item.href} className="flex items-center gap-1.5 rounded-control px-3 py-2 text-ink hover:bg-brand-subtle hover:text-ink-brand">
              <Icon name={item.icon} size={18} />
              {item.label}
            </Link>
          ))}
        </nav>
        <div className="ml-auto flex items-center gap-4 whitespace-nowrap text-sm font-semibold">
          <Link href="/deals" className="text-ink-accent">Ưu đãi</Link>
          <span className="hidden text-ink-secondary md:inline">VI · VND</span>
          <Suspense fallback={<span className="skeleton h-9 w-28 rounded-full" />}>
            <UserMenu />
          </Suspense>
        </div>
      </div>
    </header>
  );
}

async function UserMenu() {
  const { user } = await getSession();
  if (!user) {
    return (
      <div className="flex items-center gap-2">
        <Link href="/login" className="rounded-control border border-brand px-4 py-2 text-ink-brand">Đăng nhập</Link>
        <Link href="/register" className="rounded-control bg-brand px-4 py-2 text-white hover:bg-brand-strong">Đăng ký</Link>
      </div>
    );
  }
  const initials = user.name.split(" ").filter(Boolean).slice(-2).map((w) => w[0]).join("").toUpperCase();
  return (
    <div className="flex items-center gap-4">
      <Link href="/favorites" aria-label="Đã lưu" className="text-ink hover:text-ink-brand"><Icon name="heart" /></Link>
      <span className="relative text-ink" aria-label="Thông báo"><Icon name="bell" /><i className="absolute -right-0.5 -top-0.5 size-2 rounded-full bg-accent" /></span>
      <Link href="/trips" className="flex items-center gap-1.5 text-ink hover:text-ink-brand"><Icon name="briefcase" size={18} />Chuyến đi</Link>
      <span className="flex items-center gap-2">
        <span className="grid size-9 place-items-center rounded-full bg-accent text-xs font-bold text-white">{initials}</span>
        <span className="hidden xl:inline">{user.name}</span>
      </span>
      <form action={logout}>
        <button className="text-ink-tertiary hover:text-ink-danger" aria-label="Đăng xuất"><Icon name="logout" size={18} /></button>
      </form>
    </div>
  );
}

const FOOTER = [
  { title: "Về Vivu", links: [["Giới thiệu", "/"], ["Tuyển dụng", "/"], ["Tin tức", "/explore"], ["Liên hệ", "/"]] },
  { title: "Dịch vụ", links: [["Khách sạn", "/"], ["Vé máy bay", "/flights"], ["Xe khách", "/bus"], ["Tàu hoả", "/train"]] },
  { title: "Hỗ trợ", links: [["Trung tâm trợ giúp", "/"], ["Chính sách huỷ & hoàn tiền", "/"], ["Điều khoản sử dụng", "/"], ["Dành cho đối tác", "http://localhost:5173"]] },
];

/** Figma component "Web Footer". */
export function Footer() {
  return (
    <footer className="mt-auto bg-ink text-white/70">
      <div className="mx-auto grid max-w-6xl gap-8 px-6 py-12 md:grid-cols-[1.4fr_1fr_1fr_1fr_1fr]">
        <div className="flex flex-col gap-3">
          <Logo inverse />
          <p className="text-sm">Đi muôn nơi, vui muôn kiểu. Đặt khách sạn, vé máy bay, xe khách, tàu hoả trong một ứng dụng.</p>
          <p className="text-sm font-semibold text-white">Hotline 1900 6868 · Hỗ trợ 24/7</p>
        </div>
        {FOOTER.map((col) => (
          <div key={col.title} className="flex flex-col gap-2 text-sm">
            <h3 className="mb-1 font-semibold text-white">{col.title}</h3>
            {col.links.map(([l, h]) => <Link key={l} href={h} className="hover:text-white">{l}</Link>)}
          </div>
        ))}
        <div className="flex flex-col gap-2 text-sm">
          <h3 className="mb-1 font-semibold text-white">Tải ứng dụng Vivu</h3>
          <span className="w-fit rounded-control border border-white/30 px-3 py-2 text-xs"><span className="block text-white/60">Tải về trên</span><b className="text-white">App Store</b></span>
          <span className="w-fit rounded-control border border-white/30 px-3 py-2 text-xs"><span className="block text-white/60">Tải về trên</span><b className="text-white">Google Play</b></span>
        </div>
      </div>
      <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 border-t border-white/10 px-6 py-5 text-xs">
        <p>© 2026 Vivu · Dự án portfolio – thanh toán ở chế độ sandbox, không trừ tiền thật.</p>
        <div className="flex gap-2">
          {["VNPay", "MoMo", "ZaloPay", "Napas", "Visa", "Mastercard"].map((p) => <span key={p} className="rounded bg-white/10 px-2 py-1 font-semibold text-white">{p}</span>)}
        </div>
      </div>
    </footer>
  );
}
