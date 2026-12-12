const timeFmt = new Intl.DateTimeFormat("vi-VN", { hour: "2-digit", minute: "2-digit", timeZone: "Asia/Ho_Chi_Minh" });
const dayFmt = new Intl.DateTimeFormat("vi-VN", { weekday: "short", day: "2-digit", month: "2-digit", timeZone: "Asia/Ho_Chi_Minh" });

export const hm = (iso?: string) => (iso ? timeFmt.format(new Date(iso)) : "–");
export const dayOf = (iso?: string) => (iso ? dayFmt.format(new Date(iso)) : "–");
export const duration = (minutes?: number) => (minutes == null ? "" : `${Math.floor(minutes / 60)}g${String(minutes % 60).padStart(2, "0")}`);

export const FARE_LABELS: Record<string, string> = { SAVER: "Tiết kiệm", FLEX: "Linh hoạt", BUSINESS: "Thương gia" };

export const TICKET_STATUS: Record<string, { label: string; tone: string }> = {
  PENDING_PAYMENT: { label: "Chờ thanh toán", tone: "bg-accent-subtle text-ink-accent" },
  CONFIRMED: { label: "Đã xác nhận", tone: "bg-success-subtle text-ink-success" },
  TICKETED: { label: "Đã xuất vé", tone: "bg-success-subtle text-ink-success" },
  TICKETING_FAILED: { label: "Xuất vé lỗi · đã hoàn tiền", tone: "bg-danger-subtle text-ink-danger" },
  CANCELLED: { label: "Đã huỷ", tone: "bg-surface-alt text-ink-secondary" },
  EXPIRED: { label: "Hết hạn giữ chỗ", tone: "bg-surface-alt text-ink-secondary" },
};
