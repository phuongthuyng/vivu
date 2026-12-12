import Link from "next/link";
import { Suspense } from "react";
import { logout } from "@/app/actions/auth";
import { getSession } from "@/lib/session";

const NAV: { label: string; href?: string; soon?: boolean }[] = [
  { label: "Khách sạn", href: "/" },
  { label: "Vé máy bay", href: "/flights" },
  { label: "Xe khách", href: "/bus" },
  { label: "Tàu hoả", href: "/train" },
];

export function Logo() {
  return (
    <Link href="/" className="flex items-center gap-2" aria-label="Vivu – trang chủ">
      <span className="grid size-9 place-items-center rounded-xl bg-brand text-lg font-extrabold text-white">V</span>
      <span className="text-2xl font-extrabold tracking-tight text-brand">
        viv<span className="text-accent">u</span>
      </span>
    </Link>
  );
}

export function Header() {
  return (
    <header className="sticky top-0 z-20 border-b border-line bg-surface/95 backdrop-blur">
      <div className="mx-auto flex h-16 max-w-6xl items-center gap-8 px-6">
        <Logo />
        <nav className="hidden items-center gap-6 whitespace-nowrap text-sm font-medium lg:flex">
          {NAV.map((item) =>
            item.soon ? (
              <span key={item.label} className="flex items-center gap-1.5 text-ink-tertiary" title="Sắp ra mắt">
                {item.label}
                <span className="rounded bg-accent-subtle px-1.5 py-0.5 text-[10px] font-semibold text-ink-accent">Sắp có</span>
              </span>
            ) : (
              <Link key={item.label} href={item.href!} className="text-ink hover:text-ink-brand">
                {item.label}
              </Link>
            ),
          )}
        </nav>
        <div className="ml-auto flex items-center gap-5 whitespace-nowrap text-sm font-semibold">
          <span className="hidden text-ink-secondary md:inline">VI · VND</span>
          <Suspense fallback={<span className="skeleton h-8 w-24 rounded-full" />}>
            <UserMenu />
          </Suspense>
        </div>
      </div>
    </header>
  );
}

export function Footer() {
  return (
    <footer className="mt-auto bg-ink text-white/70">
      <div className="mx-auto flex max-w-6xl flex-col gap-2 px-6 py-10 text-sm md:flex-row md:justify-between">
        <p>© 2026 Vivu · Đi muôn nơi, vui muôn kiểu. Dự án portfolio – thanh toán ở chế độ sandbox.</p>
        <p>Hotline 1900 6868 (mẫu)</p>
      </div>
    </footer>
  );
}

async function UserMenu() {
  const { user } = await getSession();
  if (!user) {
    return (
      <Link href="/login" className="rounded-control bg-brand px-4 py-2 text-white hover:bg-brand-strong">
        Đăng nhập
      </Link>
    );
  }
  const initials = user.name.split(" ").filter(Boolean).slice(-2).map((w) => w[0]).join("").toUpperCase();
  return (
    <div className="flex items-center gap-4">
      <Link href="/trips" className="text-ink">
        Chuyến đi
      </Link>
      <span className="flex items-center gap-2">
        <span className="grid size-8 place-items-center rounded-full bg-accent text-xs font-bold text-white">{initials}</span>
        <span className="hidden xl:inline">{user.name}</span>
      </span>
      <form action={logout}>
        <button className="text-ink-tertiary hover:text-ink-danger">Đăng xuất</button>
      </form>
    </div>
  );
}
