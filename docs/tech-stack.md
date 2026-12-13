# Tech stack: planned vs. built

Status as of December 2026. ✅ in the repo · ➖ deliberately replaced · ⏳ not built yet (see `roadmap.md`).

| Area | Planned | Status |
|---|---|---|
| Backend | Java 21, Spring Boot, Spring Modulith modular monolith | ✅ Boot 4.2, Modulith 2.2, boundary tests |
| Data | PostgreSQL + Flyway, JPA | ✅ Postgres 17, Flyway, JPA + JdbcClient for hot paths |
| Data | PostGIS for maps / nearby search | ⏳ |
| Cache | Redis | ✅ login rate limit · ⏳ quote / search caching |
| Search | OpenSearch | ⏳ Postgres `unaccent` search is enough for the demo data |
| Messaging | Kafka | ➖ in-process events + Modulith outbox; Kafka is in M6 |
| Resilience | Resilience4j | ➖ Spring Framework 7 `RetryTemplate` (no extra library) · ⏳ circuit breaker |
| Mapping / boilerplate | MapStruct, Lombok | ➖ records + hand-written mappers (AGENTS.md: no Lombok) |
| Auth | JWT, refresh rotation, roles | ✅ RS256, reuse detection · ⏳ SMS OTP, Google/Apple sign-in |
| Payments | VNPay, MoMo, ZaloPay | ✅ VNPay adapter + sandbox gateway · ⏳ MoMo, ZaloPay |
| Suppliers | Airline GDS (Amadeus), railway | ✅ simulated behind real interfaces (ADR 0004) · ⏳ Amadeus Self-Service adapter |
| Notifications | E-mail, Zalo ZNS, push | ✅ e-mail (Mailpit) · ⏳ ZNS, Expo push, Resend/SES in production |
| Images | Object storage (R2/S3) | ⏳ Figma illustrations bundled as WebP for now |
| Web | Next.js, Tailwind, typed client | ✅ Next.js 16 (PPR, server actions), Tailwind, openapi-fetch |
| Web state / forms | Zustand, React Hook Form + Zod, shadcn/ui | ➖ server components + server actions made them unnecessary |
| Back office | React + Vite, TanStack Query | ✅ |
| Mobile | Expo + Expo Router | ✅ SDK 58, native tabs, secure store, react-native-svg icons |
| Mobile release | EAS Build / Submit / Update | ⏳ |
| Monorepo | pnpm workspaces, Turborepo | ✅ pnpm · ➖ Turborepo not needed at this size |
| Tests | JUnit, Testcontainers, ArchUnit-style boundaries, JaCoCo | ✅ |
| Tests | Playwright (web), Maestro (mobile), k6 load | ⏳ |
| CI/CD | GitHub Actions, Dependabot, Docker | ✅ |
| Deploy | VPS + Caddy, Vercel, managed Postgres, Terraform | ⏳ |
| Observability | Actuator + Prometheus, OpenTelemetry, Grafana, Sentry | ✅ Actuator/Prometheus endpoint · ⏳ the rest |
