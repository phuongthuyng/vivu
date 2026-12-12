import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useState, type FormEvent } from 'react'
import { api, unwrap } from '../../lib/session'
import { day, isoDay, vnd } from '../../lib/format'
import { Card, ErrorBox, Skeleton } from '../../components/ui'

const DAYS = 28
const WEEKDAYS = ['CN', 'T2', 'T3', 'T4', 'T5', 'T6', 'T7']

/** "T6 19/12": compact enough for a 7-column grid. */
function shortDay(iso: string) {
  const d = new Date(`${iso}T00:00:00`)
  return `${WEEKDAYS[d.getDay()]} ${iso.slice(8, 10)}/${iso.slice(5, 7)}`
}

/**
 * Figma E03 · Lịch giá & phòng. Click a night to start a range, click another to end it, then bulk-edit price,
 * allotment or stop-sell. Saved through PUT /api/v1/partner/room-types/{id}/calendar.
 */
export function RatesPage() {
  const properties = useQuery({ queryKey: ['partner-properties'], queryFn: () => api.GET('/api/v1/partner/properties').then(unwrap) })
  const [roomTypeId, setRoomTypeId] = useState<string>()
  const roomTypes = (properties.data ?? []).flatMap((p) => (p.roomTypes ?? []).map((r) => ({ ...r, property: p.name })))
  const selected = roomTypeId ?? roomTypes[0]?.id

  if (properties.isError) return <ErrorBox error={properties.error} />
  if (properties.isPending) return <Skeleton className="h-96" />

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap gap-2">
        {roomTypes.map((r) => (
          <button
            key={r.id}
            onClick={() => setRoomTypeId(r.id)}
            className={`rounded-control border px-3 py-2 text-left text-sm ${selected === r.id ? 'border-brand bg-brand-subtle' : 'border-line bg-surface'}`}
          >
            <div className="font-semibold">{r.name}</div>
            <div className="text-xs text-ink-secondary">{r.property}</div>
          </button>
        ))}
      </div>
      {selected && <Calendar key={selected} roomTypeId={selected} />}
    </div>
  )
}

function Calendar({ roomTypeId }: { roomTypeId: string }) {
  const from = isoDay(0)
  const to = isoDay(DAYS - 1)
  const qc = useQueryClient()
  const key = ['calendar', roomTypeId, from]
  const cal = useQuery({
    queryKey: key,
    queryFn: () => api.GET('/api/v1/partner/room-types/{roomTypeId}/calendar', { params: { path: { roomTypeId }, query: { from, to } } }).then(unwrap),
  })
  const [range, setRange] = useState<{ start: string; end: string } | null>(null)

  const pick = (date: string) =>
    setRange((r) => (!r || r.start !== r.end ? { start: date, end: date } : date < r.start ? { start: date, end: r.start } : { start: r.start, end: date }))

  if (cal.isError) return <ErrorBox error={cal.error} />
  if (cal.isPending) return <Skeleton className="h-96" />

  return (
    <div className="grid gap-4 xl:grid-cols-[1fr_300px]">
      <Card title={`28 đêm tới · ${day(from)} – ${day(to)}`} action={<Legend />}>
        <div className="grid grid-cols-7 gap-2">
          {cal.data.map((n) => {
            const inRange = range && n.date! >= range.start && n.date! <= range.end
            const avail = n.closed ? 0 : (n.totalRooms ?? 0) - (n.heldRooms ?? 0) - (n.soldRooms ?? 0)
            const weekend = [5, 6].includes(new Date(`${n.date}T00:00:00`).getDay())
            return (
              <button
                key={n.date}
                onClick={() => pick(n.date!)}
                title={`${day(n.date)} · đã bán ${n.soldRooms}, đang giữ ${n.heldRooms}`}
                className={`flex min-w-0 flex-col items-start rounded-control border p-2 text-left text-xs transition ${
                  inRange ? 'border-brand ring-2 ring-brand/30' : 'border-line'
                } ${n.closed ? 'bg-surface-alt text-ink-tertiary' : avail === 0 ? 'bg-danger-subtle' : weekend ? 'bg-accent-subtle' : 'bg-surface'}`}
              >
                <span className="font-semibold">{shortDay(n.date!)}</span>
                <span className="mt-1 truncate text-sm font-bold text-ink-brand">{n.closed ? 'Đóng bán' : vnd(n.price)}</span>
                <span className={avail <= 2 && !n.closed ? 'font-semibold text-ink-danger' : 'text-ink-secondary'}>
                  {avail}/{n.totalRooms} trống
                </span>
              </button>
            )
          })}
        </div>
      </Card>
      <EditPanel
        roomTypeId={roomTypeId}
        range={range}
        onSaved={() => {
          setRange(null)
          void qc.invalidateQueries({ queryKey: ['calendar', roomTypeId] })
          void qc.invalidateQueries({ queryKey: ['partner-dashboard'] })
        }}
      />
    </div>
  )
}

function EditPanel({ roomTypeId, range, onSaved }: { roomTypeId: string; range: { start: string; end: string } | null; onSaved: () => void }) {
  const [price, setPrice] = useState('')
  const [rooms, setRooms] = useState('')
  const [sell, setSell] = useState<'keep' | 'open' | 'close'>('keep')
  const save = useMutation({
    mutationFn: async () => {
      const r = await api.PUT('/api/v1/partner/room-types/{roomTypeId}/calendar', {
        params: { path: { roomTypeId } },
        body: {
          from: range!.start,
          to: range!.end,
          ...(price ? { price: Number(price) } : {}),
          ...(rooms ? { totalRooms: Number(rooms) } : {}),
          ...(sell !== 'keep' ? { closed: sell === 'close' } : {}),
        },
      })
      if (r.error) unwrap(r)
    },
    onSuccess: () => {
      setPrice('')
      setRooms('')
      setSell('keep')
      onSaved()
    },
  })

  if (!range) {
    return (
      <Card title="Sửa nhanh">
        <p className="text-sm text-ink-secondary">Chọn một đêm, rồi chọn đêm kết thúc để sửa cả khoảng.</p>
      </Card>
    )
  }

  const submit = (e: FormEvent) => {
    e.preventDefault()
    save.mutate()
  }
  const input = 'w-full rounded-control border border-line px-3 py-2 text-sm outline-none focus:border-brand'
  return (
    <Card title={`Sửa ${day(range.start)}${range.end !== range.start ? ` → ${day(range.end)}` : ''}`}>
      <form onSubmit={submit} className="flex flex-col gap-3 text-sm">
        <label className="flex flex-col gap-1 font-medium">
          Giá mỗi đêm (đ)
          <input value={price} onChange={(e) => setPrice(e.target.value.replace(/\D/g, ''))} inputMode="numeric" placeholder="Giữ nguyên" className={input} />
        </label>
        <label className="flex flex-col gap-1 font-medium">
          Tổng số phòng mở bán
          <input value={rooms} onChange={(e) => setRooms(e.target.value.replace(/\D/g, ''))} inputMode="numeric" placeholder="Giữ nguyên" className={input} />
        </label>
        <div className="flex gap-2">
          {(
            [
              ['keep', 'Giữ nguyên'],
              ['open', 'Mở bán'],
              ['close', 'Đóng bán'],
            ] as const
          ).map(([v, l]) => (
            <button
              type="button"
              key={v}
              onClick={() => setSell(v)}
              className={`flex-1 rounded-control border px-2 py-1.5 text-xs font-semibold ${sell === v ? 'border-brand bg-brand-subtle text-ink-brand' : 'border-line'}`}
            >
              {l}
            </button>
          ))}
        </div>
        {save.isError && <ErrorBox error={save.error} />}
        <button disabled={save.isPending || (!price && !rooms && sell === 'keep')} className="rounded-control bg-brand py-2.5 font-semibold text-white disabled:opacity-50">
          {save.isPending ? 'Đang lưu…' : 'Lưu thay đổi'}
        </button>
      </form>
    </Card>
  )
}

function Legend() {
  return (
    <div className="flex gap-3 text-xs text-ink-secondary">
      <span className="flex items-center gap-1"><i className="size-3 rounded bg-accent-subtle" /> Cuối tuần</span>
      <span className="flex items-center gap-1"><i className="size-3 rounded bg-danger-subtle" /> Hết phòng</span>
      <span className="flex items-center gap-1"><i className="size-3 rounded bg-surface-alt" /> Đóng bán</span>
    </div>
  )
}
