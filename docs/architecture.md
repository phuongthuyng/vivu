# Architecture

## Style: modular monolith
One deployable Spring Boot application, split into **modules with enforced boundaries** (Spring Modulith).
Each module could become a separate service later; today that would only add network failure modes, distributed
transactions and ops cost without benefit. Rationale: [ADR-0001](adr/0001-modular-monolith.md).

## Modules

| Module | Responsibility | Public API | Publishes | Depends on |
|---|---|---|---|---|
| `identity` | Accounts, roles, JWT, refresh-token rotation, HTTP security config | `Role` | – | shared |
| `catalog` | Cities, properties, room types; search (price, stars, type, amenity filters) & detail | `CatalogApi` | – | inventory |
| `inventory` | Per-night allotment & price, holds | `InventoryApi`, `RoomUnavailableException` | – | shared |
| `booking` | Booking aggregate & state machine, voucher discount before tax | `BookingQueries`, `BookingStatus` | `BookingConfirmed`, `BookingCancelled` | catalog, inventory, payment, promotion |
| `promotion` | Vouchers: quote, atomic redemption in the caller's transaction, once per customer, give-back on cancel | `PromotionApi` | – | shared |
| `favorite` | Saved properties per customer | – | – | catalog |
| `payment` | Payment sessions, gateways (Sandbox, VNPay), webhooks, refunds; routes outcomes by `ProductType` | `PaymentApi`, `PaymentMethod`, `ProductType` | `PaymentSucceeded`, `PaymentFailed` | shared |
| `transport` | Bus & train trips, seat maps, seat-level holds, ticket orders | `TransportKind` | `TicketConfirmed` | payment |
| `flight` | Flight search, re-price, PNR hold, ticketing via `FlightSupplier` (GDS simulator) | – | `FlightTicketed` | payment |
| `notification` | E-mails from domain events | – | – | booking, transport, flight (events) |
| `partner` | Extranet API (dashboard, rates, availability, bookings) | – | – | catalog, inventory, booking |
| `admin` | Admin console API (dashboard, bookings) | – | – | booking |
| `shared` | Errors (problem+json), `StayDates`, `CurrentUser`, platform config | everything | – | – |

`./mvnw test` regenerates PlantUML/C4 diagrams of these modules in `apps/api/target/spring-modulith-docs`.

### Why payment does not know about booking
`booking` calls `PaymentApi` to start a payment; `payment` reports the outcome with an event that `booking` listens to.
A payment is attached to an opaque `referenceId`, so the same module will serve flights, bus and train orders without
change, and there is no dependency cycle.

## Request flow: book a room

```mermaid
sequenceDiagram
  participant C as Client
  participant B as booking
  participant I as inventory
  participant P as payment
  participant G as Gateway (Sandbox/VNPay)
  C->>B: POST /bookings (Idempotency-Key)
  B->>I: hold(roomType, dates, rooms)  [same TX]
  I-->>B: holdId, price
  B-->>C: 201 PENDING_PAYMENT (expires in 15 min)
  C->>B: POST /bookings/{code}/payments
  B->>P: initiate(referenceId, amount)
  P-->>C: redirectUrl
  C->>G: pay on hosted page
  G->>P: signed callback (IPN)
  P->>P: verify HMAC, amount; mark SUCCEEDED
  P--)B: PaymentSucceeded (outbox, after commit, retried)
  B->>I: confirm(holdId)
  B--)C: BookingConfirmed → e-mail
```

## Data
- PostgreSQL 17, one schema, **tables owned by exactly one module** (no cross-module joins or foreign keys across
  module boundaries; modules reference each other by id).
- Flyway migrations per module (`V1__identity`, `V2__catalog`, …). `ddl-auto=validate` guards drift.
- Demo data lives in `db/seed` and is only applied with the `dev` profile.
- Money: `BIGINT` VND. Time: `TIMESTAMPTZ` in UTC; stay dates are `DATE` in Vietnam time. See [ADR-0005](adr/0005-money-and-time.md).

## Cross-cutting concerns
| Concern | Implementation |
|---|---|
| AuthN | Stateless JWT (RS256), 15-min access tokens, 30-day rotating refresh tokens (hashed) |
| AuthZ | Roles `CUSTOMER`, `PARTNER`, `ADMIN` in the token; URL rules in `SecurityConfig`; ownership checks in services |
| Errors | `ApiException` → RFC 9457 `application/problem+json` with stable `code` |
| Reliability | Transactional outbox (event publication registry), idempotency keys, idempotent webhooks, `SKIP LOCKED` jobs |
| Concurrency | Optimistic locking (`@Version`) on aggregates; pessimistic ordered locks for inventory |
| Observability | Actuator health/liveness/readiness, Prometheus metrics, structured logs (OpenTelemetry tracing: roadmap) |
| API docs | OpenAPI 3 at `/v3/api-docs`, Swagger UI at `/swagger-ui.html`; TS client generated from it |

## Deployment (target)
Container image (layered, non-root, JRE 21) → any container host. The planned demo deployment is a single VPS with
Docker Compose behind Caddy (automatic HTTPS), managed Postgres, and the web app on Vercel. See the roadmap.
