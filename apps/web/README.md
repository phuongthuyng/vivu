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
| `/checkout` | W04 · Thanh toán | 🚧 summary only (login + payment UI in M2) |
| 404 | W21 | ✅ |
