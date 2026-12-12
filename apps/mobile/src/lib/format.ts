const vndFmt = new Intl.NumberFormat('vi-VN');
export const vnd = (n?: number | null) => (n == null ? '–' : `${vndFmt.format(n)}đ`);

const WEEKDAYS = ['CN', 'T2', 'T3', 'T4', 'T5', 'T6', 'T7'];
/** "T6, 26/12" */
export const shortDay = (iso?: string) => {
  if (!iso) return '–';
  const d = new Date(`${iso}T00:00:00`);
  return `${WEEKDAYS[d.getDay()]}, ${iso.slice(8, 10)}/${iso.slice(5, 7)}`;
};

/** yyyy-MM-dd in Vietnam time, today + n days. */
export function isoDay(offsetDays = 0) {
  return new Date(Date.now() + 7 * 3600_000 + offsetDays * 86_400_000).toISOString().slice(0, 10);
}

export const STATUS: Record<string, { label: string; bg: string; fg: string }> = {
  PENDING_PAYMENT: { label: 'Chờ thanh toán', bg: '#FFF4EC', fg: '#E8620A' },
  CONFIRMED: { label: 'Đã xác nhận', bg: '#E8F6EF', fg: '#12805C' },
  CANCELLED: { label: 'Đã huỷ', bg: '#F1F3F5', fg: '#5F6770' },
  EXPIRED: { label: 'Hết hạn', bg: '#F1F3F5', fg: '#9AA1A9' },
  COMPLETED: { label: 'Hoàn thành', bg: '#E6F5F4', fg: '#00807A' },
};

export const AMENITIES: Record<string, string> = {
  WIFI: 'Wi-Fi',
  BREAKFAST: 'Bữa sáng',
  AIR_CONDITIONING: 'Điều hoà',
  POOL: 'Hồ bơi',
  SPA: 'Spa',
  AIRPORT_SHUTTLE: 'Đưa đón sân bay',
};
