# Roadmap

Status legend: ✅ done · 🚧 in progress · ⏳ planned

## M1 — Backend core ✅
- ✅ Modular monolith skeleton, module boundary tests, OpenAPI
- ✅ Identity: register/login, JWT RS256, rotating refresh tokens with reuse detection, login rate limit
- ✅ Catalog: cities, properties, room types, accent-insensitive search, property detail with live prices
- ✅ Inventory: nightly allotment & prices, atomic multi-night holds, concurrency test
- ✅ Booking: idempotent create, state machine, expiry job, cancellation policy & refunds, late-payment refunds
- ✅ Payment: simulated gateway with hosted page + signed callbacks, VNPay adapter, idempotent webhooks, outbox events
- ✅ Notifications by e-mail (Mailpit locally)
- ✅ Partner API (rate calendar, bookings) and Admin API (bookings)
- ✅ Docker image, Compose, CI with integration tests and coverage

## M2 — Customer website (Next.js) 🚧
- ✅ Generated TypeScript API client, design tokens from Figma, Partial Prerendering
- ✅ Home, search results (live availability, sorting), property detail
- ✅ Login/register with httpOnly cookie session and silent refresh
- ✅ Checkout → sandbox payment → async confirmation → my trips → cancel with refund
- ✅ Figma-faithful header/footer, home (W01), result filters (W02), illustrated galleries, favourites (W16), deals (W14), explore
- ⏳ Map on results, account/profile page, SSR landing pages for SEO, Playwright E2E

## M3 — Back office (Extranet + Admin) 🚧
- ✅ React + Vite SPA, one role-aware login, typed client + TanStack Query
- ✅ API: partner dashboard (revenue, occupancy, arrivals), admin dashboard (GMV, conversion, cancellations), daily series
- ✅ Extranet: dashboard (E02), 28-night rate & availability calendar with range bulk edit (E03), bookings (E04)
- ✅ Admin: dashboard (A01), all bookings (A06)
- ⏳ Extranet: reviews, payouts, promotions, property profile, staff. Admin: partner approval, refunds queue,
  vouchers, users, support tickets (Figma E05–E09, A02–A09)

## M4 — Mobile app (Expo) 🚧
- ✅ Expo SDK 58 + Expo Router, native tabs (SF Symbols on iOS), shared tokens and typed client
- ✅ Search, hotel detail, checkout, sandbox payment via in-app auth session + `vivu://` deep link, result polling
- ✅ My trips, trip detail, cancellation with refund policy; account with sign-in / sign-up
- ✅ Refresh token in Keychain/Keystore (expo-secure-store), single-flight token refresh
- ✅ Five tabs per Figma (Trang chủ, Khám phá, Chuyến đi, Đã lưu, Tài khoản); home (04) with category grid and promo; hotel detail (08) with sticky booking bar; saved list, voucher wallet, voucher at checkout
- ⏳ Push notifications (booking confirmed), EAS builds to TestFlight / Play internal testing, Maestro E2E

## M5 — More products 🚧
- ✅ Payments routed by product type (hotel, bus, train, flight)
- ✅ Bus & train: timetable, seat/berth maps by deck/carriage, seat-level holds with lazy expiry, 30-way race test,
  ticket orders, 90% refund until 24h before departure; web search + seat picker
- ✅ Flights: GDS simulator (latency, transient errors, fare changes, ticketing failures), re-price → PNR → pay →
  ticket saga with compensation, RetryTemplate backoff, fare-family refund rules; web search + checkout (ADR-0006)
- ✅ Web: silent session renewal in `proxy.ts` before rendering
- ⏳ Mobile screens for bus/train/flights, pickup points, round trips, Amadeus Self-Service adapter
- ✅ Vouchers (percent/fixed, caps, minimum order, usage limits, once per customer) and favourites
- ⏳ Reviews, loyalty points (Vivu Xu), vouchers for bus/train/flights

## M6 — Production hardening ⏳
- OpenTelemetry tracing + Grafana dashboards, Sentry
- OpenSearch for search, Redis caching of quotes
- Kafka externalisation of domain events; notification as a separate service
- k6 load tests with published results; Playwright E2E in CI
- Deploy: VPS + Caddy (HTTPS) + managed Postgres; web on Vercel; preview environments per PR
