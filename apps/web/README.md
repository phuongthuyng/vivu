# @vivu/web — customer website

Next.js (App Router, Cache Components) website for searching and booking stays. Pages are server-rendered and call
the API server-side through the typed client in `@vivu/api-client`, so the API URL is never exposed to browsers.

```bash
pnpm --filter @vivu/web dev        # http://localhost:3000 (API must run on :8080, see root README)
pnpm --filter @vivu/web build
```

| Route | Figma frame | Status |
|---|---|---|
| `/` | W01 · Trang chủ | ✅ search + destinations from API |
| `/search` | W02 · Kết quả khách sạn | ✅ live availability & prices, sorting |
| `/hotels/[slug]` | W03 · Chi tiết khách sạn | ✅ rooms with live prices |
| `/login`, `/register` | W09 · Đăng nhập | ✅ httpOnly cookie session, silent token refresh |
| `/checkout` | W04 · Thanh toán | ✅ holds rooms (idempotent), redirects to sandbox payment |
| `/booking/result` | W05 · Đặt phòng thành công | ✅ waits for async confirmation |
| `/trips`, `/trips/[code]` | W10 · Chuyến đi, W17 · Chi tiết đặt chỗ | ✅ pay again, cancel with refund policy |
| 404 | W21 | ✅ |

## Auth design
Access and refresh tokens are stored in **httpOnly, SameSite=Lax cookies** set by server actions, so browser
JavaScript never sees them. Server components call `requireAccessToken()`; when the 15-minute access token has expired
the user is bounced through `/auth/refresh` (a route handler, the only place besides server actions that may write
cookies), which rotates the refresh token and returns to the original page. Post-login redirects only accept relative
paths (no open redirects).
