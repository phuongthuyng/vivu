# AGENTS.md

Instructions for AI coding agents and for humans who want the short version.
Read this before changing code. Deeper context lives in `docs/`.

## What this is
**Vivu** is a travel-booking platform for Vietnam: hotels, flights, buses and trains. It ships as a customer app, a
customer website, a partner Extranet (hotels / bus operators) and an internal Admin console. Partners and suppliers that
we cannot integrate for real (airline GDS, railway) are **simulated behind the same interfaces a real integration
would use**. See `docs/adr/0004-simulated-suppliers.md`.

## Repository map
| Path | What |
|---|---|
| `apps/api` | Java 21 · Spring Boot 4 · Spring Modulith modular monolith (the backend) |
| `apps/web` | Next.js customer website (SSR for SEO pages) |
| `apps/backoffice` | React + Vite SPA: partner Extranet and Admin console (one role-aware login) |
| `apps/mobile` | Expo (SDK 58) / React Native customer app, Expo Router |
| `packages/*` | Shared TypeScript packages (design tokens, generated API client) |
| `docs/` | Architecture, ADRs, domain docs, roadmap |
| `compose.yaml` | Local Postgres, Redis, Mailpit (+ the API with `--profile app`) |

## Commands
```bash
docker compose up -d                       # Postgres :5442, Redis :6389, Mailpit :1035 (UI :8035)
cd apps/api && ./mvnw spring-boot:run -Dspring-boot.run.profiles=dev   # API on :8080 with demo data
cd apps/api && ./mvnw test                 # unit + architecture tests (no Docker needed)
cd apps/api && ./mvnw verify               # + integration tests with Testcontainers (Docker required)
pnpm install && pnpm dev:web              # website on :3000 (needs the API on :8080)
pnpm dev:backoffice                        # Extranet + Admin on :5173
pnpm dev:mobile                            # Expo dev server (Expo Go, or press w for web)
pnpm api-client:generate                   # refresh the typed client after API changes (API must run)
```
Swagger UI: http://localhost:8080/swagger-ui.html · Demo accounts (password `Vivu@2026`): `customer@vivu.test`,
`partner@vivu.test`, `admin@vivu.test`.

## Backend rules (enforced by `ModularityTests` — the build fails otherwise)
- Package-by-module under `com.vivu.<module>`. The module's **root package is its public API** (interfaces, records,
  events). Everything else goes in `com.vivu.<module>.internal` and is invisible to other modules.
- Modules talk through the public API interface (synchronous) or **domain events** (asynchronous, via
  `@ApplicationModuleListener`). Never import another module's `internal` package. No dependency cycles.
- Current dependency direction: `booking → catalog, inventory, payment, promotion`; `favorite → catalog`; `catalog → inventory`;
  `partner → catalog, inventory, booking`; `admin → booking`; `transport → payment`; `flight → payment`;
  `notification → booking, transport, flight`. `payment`, `inventory` and `promotion` depend on nothing but `shared`; payment events
  carry a `ProductType` and each module ignores the others'.
- `shared` is the only OPEN module; keep it tiny (errors, time, security helpers). No business logic there.

## Coding conventions
- **Money** is `long` VND (no decimals, never `double`). **Time**: store `Instant`/`TIMESTAMPTZ` (UTC); stay dates are
  `LocalDate` in Asia/Ho_Chi_Minh (`StayDates`). Inject `Clock`, never call `Instant.now()` directly.
- Errors: throw `ApiException` with a stable `UPPER_SNAKE` code; it is rendered as RFC 9457 problem+json.
  User-facing messages are Vietnamese; code, comments and docs are English.
- Controllers stay thin; transactions live in services. Records for DTOs. Constructor injection, package-private classes.
- DB changes = **new** Flyway migration `V<n>__<module>_<what>.sql`. Never edit a migration that has been merged.
  `ddl-auto=validate` will fail the app if entities and schema disagree.
- Anything touching inventory, payments or booking state must keep these invariants (see `docs/domain/booking-lifecycle.md`):
  no overselling, idempotent payment callbacks, every state change goes through `BookingStatus.canTransitionTo`.
- Security: new endpoints are authenticated by default (`SecurityConfig`). Partner endpoints must check ownership and
  answer **404** (not 403) for resources the caller does not own.

## Definition of done
1. `./mvnw verify` is green (unit, integration, modularity).
2. New behaviour has tests: unit tests for pure logic, an `*IT` for cross-module or HTTP flows.
3. Docs updated when you change architecture (`docs/architecture.md`, a new ADR) or the roadmap status.
4. Conventional Commit message (`feat(booking): …`, `fix(payment): …`).

## Don'ts
- Don't add a library when the JDK/Spring already does it. Don't introduce Lombok.
- Don't put secrets in code or `application*.yml`; use env vars (see `.env.example`).
- Don't call real payment providers or send real SMS in tests; use the sandbox gateway and Mailpit.
