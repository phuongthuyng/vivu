export const STATUS: Record<string, { label: string; tone: string }> = {
  PENDING_PAYMENT: { label: "Chờ thanh toán", tone: "bg-accent-subtle text-ink-accent" },
  CONFIRMED: { label: "Đã xác nhận", tone: "bg-success-subtle text-ink-success" },
  CANCELLED: { label: "Đã huỷ", tone: "bg-surface-alt text-ink-secondary" },
  EXPIRED: { label: "Hết hạn giữ chỗ", tone: "bg-surface-alt text-ink-secondary" },
  COMPLETED: { label: "Đã hoàn thành", tone: "bg-brand-subtle text-ink-brand" },
};

export function StatusBadge({ status }: { status?: string }) {
  const s = STATUS[status ?? ""] ?? { label: status ?? "–", tone: "bg-surface-alt" };
  return <span className={`rounded-full px-3 py-1 text-xs font-semibold ${s.tone}`}>{s.label}</span>;
}

export const dateTime = (iso?: string | null) =>
  iso
    ? new Intl.DateTimeFormat("vi-VN", { dateStyle: "short", timeStyle: "short", timeZone: "Asia/Ho_Chi_Minh" }).format(new Date(iso))
    : "–";
