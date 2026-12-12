const vndFmt = new Intl.NumberFormat('vi-VN')
export const vnd = (n?: number | null) => (n == null ? '–' : `${vndFmt.format(n)}đ`)
export const compactVnd = (n?: number | null) => {
  if (n == null) return '–'
  if (n >= 1e9) return `${(n / 1e9).toLocaleString('vi-VN', { maximumFractionDigits: 2 })} tỷ`
  if (n >= 1e6) return `${(n / 1e6).toLocaleString('vi-VN', { maximumFractionDigits: 1 })} tr`
  return vnd(n)
}
export const day = (iso?: string) =>
  iso ? new Intl.DateTimeFormat('vi-VN', { weekday: 'short', day: '2-digit', month: '2-digit' }).format(new Date(`${iso}T00:00:00`)) : '–'
export const dateTime = (iso?: string) =>
  iso ? new Intl.DateTimeFormat('vi-VN', { dateStyle: 'short', timeStyle: 'short', timeZone: 'Asia/Ho_Chi_Minh' }).format(new Date(iso)) : '–'

/** yyyy-MM-dd in Vietnam time, offset by n days. */
export function isoDay(offsetDays = 0) {
  return new Date(Date.now() + 7 * 3600_000 + offsetDays * 86_400_000).toISOString().slice(0, 10)
}

export const STATUS: Record<string, { label: string; tone: string }> = {
  PENDING_PAYMENT: { label: 'Chờ thanh toán', tone: 'bg-accent-subtle text-ink-accent' },
  CONFIRMED: { label: 'Đã xác nhận', tone: 'bg-success-subtle text-ink-success' },
  CANCELLED: { label: 'Đã huỷ', tone: 'bg-surface-alt text-ink-secondary' },
  EXPIRED: { label: 'Hết hạn', tone: 'bg-surface-alt text-ink-tertiary' },
  COMPLETED: { label: 'Hoàn thành', tone: 'bg-brand-subtle text-ink-brand' },
}
