import { useQuery } from '@tanstack/react-query'
import { api, unwrap } from '../../lib/session'
import { compactVnd, day, vnd } from '../../lib/format'
import { BarChart, Card, ErrorBox, Kpi, Skeleton } from '../../components/ui'

/** Figma A01 · Admin Dashboard. */
export function AdminDashboardPage() {
  const q = useQuery({ queryKey: ['admin-dashboard'], queryFn: () => api.GET('/api/v1/admin/dashboard').then(unwrap) })
  if (q.isError) return <ErrorBox error={q.error} />
  if (q.isPending) return <Skeleton className="h-96" />
  const { today, last30Days: m, daily } = q.data
  const cancelRate = m?.bookings ? Math.round((100 * (m.cancelled ?? 0)) / m.bookings) : 0
  const conversion = m?.bookings ? Math.round((100 * ((m.confirmed ?? 0) + (m.cancelled ?? 0))) / m.bookings) : 0
  return (
    <div className="flex flex-col gap-6">
      <div className="grid gap-4 md:grid-cols-4">
        <Kpi label="GMV hôm nay" value={compactVnd(today?.grossRevenue)} note={`${today?.bookings ?? 0} đơn mới`} />
        <Kpi label="GMV 30 ngày" value={compactVnd(m?.grossRevenue)} note={`Hoàn tiền ${compactVnd(m?.refunds)}`} />
        <Kpi label="Tỉ lệ thanh toán thành công" value={`${conversion}%`} note={`${m?.expired ?? 0} đơn hết hạn giữ chỗ`} />
        <Kpi label="Tỉ lệ huỷ 30 ngày" value={`${cancelRate}%`} tone="accent" note={`${m?.cancelled ?? 0} đơn huỷ`} />
      </div>
      <Card title="GMV 14 ngày">
        <BarChart
          points={(daily ?? []).map((p) => ({
            label: p.date!.slice(8, 10),
            value: p.revenue ?? 0,
            title: `${day(p.date)}: ${vnd(p.revenue)} · ${p.bookings} đơn`,
          }))}
        />
      </Card>
      <Card title="Trạng thái đơn 30 ngày">
        <div className="grid grid-cols-2 gap-3 text-sm md:grid-cols-5">
          {[
            ['Tổng đơn', m?.bookings],
            ['Đã xác nhận', m?.confirmed],
            ['Chờ thanh toán', m?.pendingPayment],
            ['Đã huỷ', m?.cancelled],
            ['Hết hạn', m?.expired],
          ].map(([label, value]) => (
            <div key={String(label)} className="rounded-control bg-surface-alt p-3">
              <div className="text-ink-secondary">{label}</div>
              <div className="text-xl font-bold">{value ?? 0}</div>
            </div>
          ))}
        </div>
      </Card>
    </div>
  )
}
