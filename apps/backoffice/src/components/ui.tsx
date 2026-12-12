import type { ReactNode } from 'react'
import { STATUS } from '../lib/format'

export function Card({ title, action, children, className = '' }: { title?: string; action?: ReactNode; children: ReactNode; className?: string }) {
  return (
    <section className={`rounded-card border border-line bg-surface p-5 ${className}`}>
      {(title || action) && (
        <div className="mb-4 flex items-center justify-between gap-3">
          {title && <h2 className="font-bold">{title}</h2>}
          {action}
        </div>
      )}
      {children}
    </section>
  )
}

export function Kpi({ label, value, note, tone = 'brand' }: { label: string; value: string; note?: string; tone?: 'brand' | 'accent' }) {
  return (
    <div className="rounded-card border border-line bg-surface p-5">
      <div className="text-sm text-ink-secondary">{label}</div>
      <div className={`mt-2 text-2xl font-extrabold ${tone === 'accent' ? 'text-ink-accent' : 'text-ink'}`}>{value}</div>
      {note && <div className="mt-1 text-xs text-ink-tertiary">{note}</div>}
    </div>
  )
}

export function StatusBadge({ status }: { status?: string }) {
  const s = STATUS[status ?? ''] ?? { label: status ?? '–', tone: 'bg-surface-alt' }
  return <span className={`whitespace-nowrap rounded-full px-2.5 py-1 text-xs font-semibold ${s.tone}`}>{s.label}</span>
}

/** Minimal accessible bar chart (no chart library needed for one series). */
export function BarChart({ points }: { points: { label: string; value: number; title: string }[] }) {
  const max = Math.max(1, ...points.map((p) => p.value))
  return (
    <div className="flex h-48 items-end gap-1.5" role="img" aria-label="Biểu đồ doanh thu theo ngày">
      {points.map((p) => (
        <div key={p.label} className="flex h-full flex-1 flex-col items-center justify-end gap-1" title={p.title}>
          <div className="w-full rounded-t-md bg-brand/85 transition-all hover:bg-brand" style={{ height: `${Math.max(2, (p.value / max) * 100)}%` }} />
          <span className="text-[10px] text-ink-tertiary">{p.label}</span>
        </div>
      ))}
    </div>
  )
}

export function Empty({ children }: { children: ReactNode }) {
  return <p className="rounded-control border border-dashed border-line-strong p-6 text-center text-sm text-ink-secondary">{children}</p>
}

export function ErrorBox({ error }: { error: unknown }) {
  return <p className="rounded-control bg-danger-subtle p-4 text-sm text-ink-danger">{error instanceof Error ? error.message : 'Đã có lỗi xảy ra'}</p>
}

export function Skeleton({ className = 'h-24' }: { className?: string }) {
  return <div className={`animate-pulse rounded-card bg-surface-alt ${className}`} />
}
