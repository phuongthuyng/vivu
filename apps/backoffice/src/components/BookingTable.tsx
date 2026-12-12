import { useQuery } from '@tanstack/react-query'
import { useDeferredValue, useState } from 'react'
import type { Schemas } from '@vivu/api-client'
import { day, STATUS, vnd } from '../lib/format'
import { Card, Empty, ErrorBox, Skeleton, StatusBadge } from './ui'

type Page = Schemas['Page']
type Fetcher = (q: { status?: string; q?: string; page: number; size: number }) => Promise<Page>

/** Shared by Extranet (E04 · Quản lý đặt phòng) and Admin (A06 · Đơn đặt chỗ); the fetcher scopes the data. */
export function BookingTable({ scope, fetcher, showProperty }: { scope: string; fetcher: Fetcher; showProperty?: boolean }) {
  const [status, setStatus] = useState<string>('')
  const [text, setText] = useState('')
  const [page, setPage] = useState(0)
  const q = useDeferredValue(text.trim())
  const size = 15
  const query = useQuery({
    queryKey: ['bookings', scope, status, q, page],
    queryFn: () => fetcher({ status: status || undefined, q: q || undefined, page, size }),
    placeholderData: (prev) => prev,
  })
  const items = query.data?.items ?? []
  const total = query.data?.total ?? 0

  return (
    <Card>
      <div className="mb-4 flex flex-wrap items-center gap-2">
        <input
          value={text}
          onChange={(e) => {
            setText(e.target.value)
            setPage(0)
          }}
          placeholder="Tìm mã đơn hoặc tên khách…"
          className="w-72 rounded-control border border-line px-3 py-2 text-sm outline-none focus:border-brand"
        />
        {['', ...Object.keys(STATUS)].map((s) => (
          <button
            key={s || 'all'}
            onClick={() => {
              setStatus(s)
              setPage(0)
            }}
            className={`rounded-full border px-3 py-1.5 text-xs font-semibold ${status === s ? 'border-brand bg-brand text-white' : 'border-line bg-surface'}`}
          >
            {s ? STATUS[s].label : 'Tất cả'}
          </button>
        ))}
      </div>
      {query.isError ? (
        <ErrorBox error={query.error} />
      ) : query.isPending ? (
        <Skeleton className="h-64" />
      ) : items.length === 0 ? (
        <Empty>Không có đơn phù hợp.</Empty>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-surface-alt text-xs text-ink-secondary">
              <tr>
                <th className="px-3 py-2.5">Mã đơn</th>
                <th className="px-3 py-2.5">Khách</th>
                {showProperty && <th className="px-3 py-2.5">Chỗ ở</th>}
                <th className="px-3 py-2.5">Phòng</th>
                <th className="px-3 py-2.5">Ngày ở</th>
                <th className="px-3 py-2.5 text-right">Giá trị</th>
                <th className="px-3 py-2.5">Trạng thái</th>
              </tr>
            </thead>
            <tbody>
              {items.map((b) => (
                <tr key={b.id} className="border-t border-line">
                  <td className="whitespace-nowrap px-3 py-3 font-mono font-semibold text-ink-brand">{b.code}</td>
                  <td className="px-3 py-3">
                    <div className="whitespace-nowrap font-medium">{b.guestName}</div>
                    <div className="text-xs text-ink-tertiary">{b.guestPhone}</div>
                  </td>
                  {showProperty && <td className="min-w-40 px-3 py-3">{b.propertyName}</td>}
                  <td className="px-3 py-3">
                    {b.rooms} × {b.roomTypeName}
                  </td>
                  <td className="whitespace-nowrap px-3 py-3">
                    {day(b.checkIn)} → {day(b.checkOut)}
                  </td>
                  <td className="px-3 py-3 text-right font-semibold">
                    {vnd(b.total)}
                    {b.refundAmount ? <div className="text-xs font-normal text-ink-success">hoàn {vnd(b.refundAmount)}</div> : null}
                  </td>
                  <td className="px-3 py-3">
                    <StatusBadge status={b.status} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      <div className="mt-4 flex items-center justify-between text-sm text-ink-secondary">
        <span>{total.toLocaleString('vi-VN')} đơn</span>
        <div className="flex gap-2">
          <button disabled={page === 0} onClick={() => setPage((p) => p - 1)} className="rounded-control border border-line px-3 py-1.5 disabled:opacity-40">
            ‹ Trước
          </button>
          <span className="px-2 py-1.5">Trang {page + 1}</span>
          <button disabled={(page + 1) * size >= total} onClick={() => setPage((p) => p + 1)} className="rounded-control border border-line px-3 py-1.5 disabled:opacity-40">
            Sau ›
          </button>
        </div>
      </div>
    </Card>
  )
}
