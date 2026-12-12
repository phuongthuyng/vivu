import { NavLink, Outlet, useMatches } from 'react-router'
import { useAuth } from '../lib/auth-context'

type Item = { to: string; label: string; end?: boolean }

const MENUS: Record<'PARTNER' | 'ADMIN', Item[]> = {
  PARTNER: [
    { to: '/extranet', label: 'Tổng quan', end: true },
    { to: '/extranet/rates', label: 'Lịch giá & phòng' },
    { to: '/extranet/bookings', label: 'Đặt phòng' },
  ],
  ADMIN: [
    { to: '/admin', label: 'Dashboard', end: true },
    { to: '/admin/bookings', label: 'Đơn đặt chỗ' },
  ],
}

/** Extranet uses a light sidebar, Admin a dark one, matching the Figma page "🏢 Extranet & Admin". */
export function Layout({ app }: { app: 'PARTNER' | 'ADMIN' }) {
  const { user, logout } = useAuth()
  const dark = app === 'ADMIN'
  const title = (useMatches().at(-1)?.handle as { title?: string } | undefined)?.title ?? ''
  return (
    <div className="flex min-h-screen">
      <aside className={`flex w-60 shrink-0 flex-col gap-1 p-4 ${dark ? 'bg-ink text-white' : 'border-r border-line bg-surface'}`}>
        <div className="mb-6 flex items-center gap-2 px-2">
          <span className="grid size-8 place-items-center rounded-lg bg-brand font-extrabold text-white">V</span>
          <span className={`text-xl font-extrabold ${dark ? 'text-white' : 'text-brand'}`}>vivu</span>
          <span className="rounded bg-accent-subtle px-1.5 py-0.5 text-[10px] font-bold text-ink-accent">{dark ? 'Admin' : 'Extranet'}</span>
        </div>
        {MENUS[app].map((m) => (
          <NavLink
            key={m.to}
            to={m.to}
            end={m.end}
            className={({ isActive }) =>
              `rounded-control px-3 py-2.5 text-sm font-medium ${
                isActive ? (dark ? 'bg-brand text-white' : 'bg-brand-subtle text-ink-brand') : dark ? 'text-white/70 hover:bg-white/10' : 'text-ink-secondary hover:bg-surface-alt'
              }`
            }
          >
            {m.label}
          </NavLink>
        ))}
        <div className={`mt-auto rounded-control p-3 text-xs ${dark ? 'bg-white/10 text-white/70' : 'bg-brand-subtle text-ink-brand'}`}>
          {dark ? 'Môi trường demo · dữ liệu mẫu' : 'Hỗ trợ đối tác: 1900 6868 (mẫu)'}
        </div>
      </aside>
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="flex h-16 items-center justify-between border-b border-line bg-surface px-8">
          <h1 className="text-xl font-bold">{title}</h1>
          <div className="flex items-center gap-3 text-sm">
            <span className="grid size-8 place-items-center rounded-full bg-accent text-xs font-bold text-white">
              {(user?.fullName ?? '?').split(' ').slice(-1)[0]?.[0]}
            </span>
            <span className="font-semibold">{user?.fullName}</span>
            <button onClick={() => void logout()} className="ml-2 text-ink-tertiary hover:text-ink-danger">
              Đăng xuất
            </button>
          </div>
        </header>
        <main className="flex-1 p-8">
          <Outlet />
        </main>
      </div>
    </div>
  )
}
