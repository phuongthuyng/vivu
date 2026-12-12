# @vivu/backoffice — Extranet + Admin console

React 19 + Vite SPA used by hotel partners (Extranet) and Vivu staff (Admin). One login; the role in the JWT decides
which app you land in. Data comes from the API through the typed `@vivu/api-client` and TanStack Query.

```bash
pnpm --filter @vivu/backoffice dev     # http://localhost:5173 (API on :8080)
```
Demo logins (password `Vivu@2026`): `partner@vivu.test` → Extranet, `admin@vivu.test` → Admin.

| Route | Figma frame | What |
|---|---|---|
| `/login` | E01 | Role-aware sign-in |
| `/extranet` | E02 · Tổng quan | 30-day revenue, occupancy next 30 days, arrivals, 14-day chart |
| `/extranet/rates` | E03 · Lịch giá & phòng | 28-night calendar per room type; select a range, bulk-edit price / allotment / stop-sell |
| `/extranet/bookings` | E04 · Quản lý đặt phòng | Bookings of own properties, status filter, search, paging |
| `/admin` | A01 · Admin Dashboard | GMV today / 30 days, payment conversion, cancellation rate, status breakdown |
| `/admin/bookings` | A06 · Đơn đặt chỗ | Every booking on the platform |

## Security notes
- Route guards are UX only; the API enforces roles (`/api/v1/partner/**` → PARTNER, `/api/v1/admin/**` → ADMIN) and
  partner ownership (foreign room types answer 404) on every request.
- The access token is kept in memory only. The refresh token sits in `sessionStorage` (cleared when the tab closes) and
  is rotated on every refresh. A backend-for-frontend with httpOnly cookies, like `apps/web` uses, is the stricter
  option and is on the roadmap for production.
