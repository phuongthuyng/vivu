import { useQuery } from '@tanstack/react-query'
import { api, unwrap } from '../../lib/session'
import { compactVnd, day, vnd } from '../../lib/format'
import { BarChart, Card, Empty, ErrorBox, Kpi, Skeleton, StatusBadge } from '../../components/ui'

/** Figma E02 · Tổng quan. */
export function PartnerDashboardPage() {
  const q = useQuery({ queryKey: ['partner-dashboard'], queryFn: () => api.GET('/api/v1/partner/dashboard').then(unwrap) })
  if (q.isError) return <ErrorBox error={q.error} />
  if (q.isPending) return <Skeleton className="h-96" />
  const d = q.data
  const s = d.last30Days!
  return (
    <div className="flex flex-col gap-6">
      <div className="grid gap-4 md:grid-cols-4">
        <Kpi label="Doanh thu 30 ngày (sau hoàn)" value={compactVnd((s.grossRevenue ?? 0) - (s.refunds ?? 0))} note={`${s.confirmed} đơn đang xác nhận`} />
        <Kpi label="Đơn mới 30 ngày" value={String(s.bookings ?? 0)} note={`${s.cancelled} huỷ · ${s.expired} hết hạn`} />
        <Kpi label="Công suất phòng 30 ngày tới" value={`${d.occupancyNext30DaysPercent}%`} note={`${d.properties} cơ sở`} />
        <Kpi label="Khách nhận phòng hôm nay" value={String(d.arrivalsToday ?? 0)} tone="accent" />
      </div>
      <div className="grid gap-6 lg:grid-cols-[3fr_2fr]">
        <Card title="Doanh thu 14 ngày">
          <BarChart
            points={(d.daily ?? []).map((p) => ({
              label: p.date!.slice(8, 10),
              value: p.revenue ?? 0,
              title: `${day(p.date)}: ${vnd(p.revenue)} · ${p.bookings} đơn`,
            }))}
          />
        </Card>
        <Card title="Sắp nhận phòng (7 ngày)">
          {(d.upcomingArrivals ?? []).length === 0 ? (
            <Empty>Chưa có khách nhận phòng trong 7 ngày tới.</Empty>
          ) : (
            <ul className="flex flex-col divide-y divide-line">
              {d.upcomingArrivals!.map((a) => (
                <li key={a.id} className="flex items-center justify-between gap-3 py-2.5 text-sm">
                  <div>
                    <div className="font-semibold">{a.guestName}</div>
                    <div className="text-xs text-ink-secondary">
                      {a.roomTypeName} · {day(a.checkIn)} → {day(a.checkOut)}
                    </div>
                  </div>
                  <StatusBadge status={a.status} />
                </li>
              ))}
            </ul>
          )}
        </Card>
      </div>
    </div>
  )
}
