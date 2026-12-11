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
Home, search results with filters and map, property detail, checkout, payment result, my trips, account.
Generated TypeScript API client, design tokens from Figma, SSR landing pages for SEO.

## M3 — Back office (Extranet + Admin) ⏳
Partner: dashboard, rate & availability calendar, bookings, reviews, payouts.
Admin: dashboard, partner approval, refunds queue, vouchers, users, support.

## M4 — Mobile app (Expo) ⏳
Same customer flows as the website, push notifications, deep link back from payment (`vivu://`).

## M5 — More products ⏳
- Flights via a simulated GDS adapter (search, fares, seat map, PNR) + Amadeus Self-Service sandbox adapter
- Bus: operators, trips, seat/berth map, pickup points (reuses inventory holds per seat)
- Train: trains, carriages, seat classes
- Vouchers & promotions, reviews, loyalty points (Vivu Xu)

## M6 — Production hardening ⏳
- OpenTelemetry tracing + Grafana dashboards, Sentry
- OpenSearch for search, Redis caching of quotes
- Kafka externalisation of domain events; notification as a separate service
- k6 load tests with published results; Playwright E2E in CI
- Deploy: VPS + Caddy (HTTPS) + managed Postgres; web on Vercel; preview environments per PR
