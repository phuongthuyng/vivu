import Link from "next/link";

const NAV = [
  { label: "Khách sạn", href: "/" },
  { label: "Vé máy bay", soon: true },
  { label: "Xe khách", soon: true },
  { label: "Tàu hoả", soon: true },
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
        <nav className="hidden items-center gap-6 text-sm font-medium md:flex">
          {NAV.map((item) =>
            item.soon ? (
              <span key={item.label} className="flex items-center gap-1.5 text-ink-tertiary" title="Sắp ra mắt">
                {item.label}
                <span className="rounded bg-accent-subtle px-1.5 py-0.5 text-[10px] font-semibold text-ink-accent">Sắp có</span>
              </span>
            ) : (
              <Link key={item.label} href={item.href!} className="text-ink-brand">
                {item.label}
              </Link>
            ),
          )}
        </nav>
        <div className="ml-auto text-sm font-semibold text-ink-secondary">VI · VND</div>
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
