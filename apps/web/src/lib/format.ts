const vndFormat = new Intl.NumberFormat("vi-VN");
const dateFormat = new Intl.DateTimeFormat("vi-VN", { weekday: "short", day: "2-digit", month: "2-digit", timeZone: "Asia/Ho_Chi_Minh" });

export const vnd = (amount: number | null | undefined) => (amount == null ? "–" : `${vndFormat.format(amount)}đ`);

export const shortDate = (isoDate: string) => dateFormat.format(new Date(`${isoDate}T00:00:00+07:00`));

/** yyyy-MM-dd for today + n days in Vietnam time. */
export function vnDatePlus(days: number): string {
  const now = new Date(Date.now() + 7 * 3600_000 + days * 86_400_000);
  return now.toISOString().slice(0, 10);
}

export const AMENITY_LABELS: Record<string, string> = {
  WIFI: "Wi-Fi miễn phí",
  BREAKFAST: "Bữa sáng",
  AIR_CONDITIONING: "Điều hoà",
  POOL: "Hồ bơi",
  SPA: "Spa",
  AIRPORT_SHUTTLE: "Đưa đón sân bay",
};

export const PROPERTY_TYPE_LABELS: Record<string, string> = {
  HOTEL: "Khách sạn",
  RESORT: "Resort",
  HOMESTAY: "Homestay",
};

export function first(value: string | string[] | undefined): string | undefined {
  return Array.isArray(value) ? value[0] : value;
}
