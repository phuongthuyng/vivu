# Vivu — travel booking platform for Vietnam

> *Đi muôn nơi, vui muôn kiểu.* Hotels, flights, buses and trains in one app, with a partner Extranet for hotels and
> bus operators and an Admin console for operations.

Vivu is a production-style portfolio project. It is built the way a real booking company would build it: a modular
backend with clear boundaries, transactional guarantees against overselling, idempotent payments with signed webhooks,
an outbox for reliable events, real infrastructure in tests, CI, and written architecture decisions. Third parties that
need commercial contracts (airline GDS, railway, live VNPay) are **simulated behind production-grade interfaces**, so
swapping in the real provider is a configuration change, not a rewrite.

[![CI](../../actions/workflows/ci.yml/badge.svg)](../../actions/workflows/ci.yml)

## Highlights

| Problem | How Vivu solves it | Where |
|---|---|---|
| 30 people tap the same bus berth at once | Seat-level holds with ordered locks; held seats expire lazily (no sweeper needed). Exactly one wins (`TransportIT`) | `transport` |
| The airline changes the price after you searched, or refuses to issue the ticket | Re-price before holding a PNR (409 `FARE_CHANGED` with the new price); if ticketing fails after payment, cancel the PNR and refund in full — a saga with compensation (ADR-0006) | `flight` |
| The flight supplier is slow or flaky | Supplier port + GDS simulator with latency, errors and fare drift; Spring `RetryTemplate` with exponential backoff; 503 after retries | `FlightService` |
| Two people book the last room at the same time | Ordered row locks + conditional decrement in one transaction, plus a DB `CHECK` constraint. **200 concurrent customers, 5 rooms → exactly 5 bookings** (integration test). | `inventory`, `InventoryConcurrencyIT` |
| Customer pays but the page closes / network retries | `Idempotency-Key` on booking creation; payment callbacks are signed (HMAC) and idempotent; IPN and browser-return can race safely | `booking`, `payment` |
| "Payment succeeded" must reliably confirm the booking | Domain events stored in an event-publication table (transactional outbox, Spring Modulith) and retried until processed | `PaymentEventListener` |
| Unpaid holds block inventory | 15-minute holds; an expiry job claims overdue bookings with `FOR UPDATE SKIP LOCKED` (safe on many instances) | `BookingExpiryJob` |
| Late payment for an expired booking | Detected and automatically refunded; never keep money for a room we cannot give | `BookingService#onPaymentSucceeded` |
| Stolen refresh tokens | Rotating refresh tokens stored as SHA-256; re-use of a rotated token revokes the whole session family | `identity` |
| Brute-force logins | Redis-backed per-account rate limit (fails open if Redis is down) | `LoginRateLimiter` |
| Partners seeing each other's data | Ownership checks on every Extranet endpoint, 404 for foreign resources | `partner` |
| Architecture erosion | Module boundaries verified on every build (`ModularityTests`); diagrams generated from code | `spring-modulith` |
| Vietnamese search ("da lat" → "Đà Lạt") | Postgres `unaccent` + matching Java normaliser | `catalog` |

## Architecture

```mermaid
flowchart LR
  subgraph Clients
    M[Mobile app<br/>Expo]:::c
    W[Website<br/>Next.js]:::c
    B[Extranet + Admin<br/>React]:::c
  end
  subgraph API["vivu-api (Spring Boot modular monolith)"]
    ID[identity] --- CAT[catalog]
    CAT --> INV[inventory]
    BK[booking] --> CAT
    BK --> INV
    BK --> PAY[payment]
    PAY -. PaymentSucceeded .-> BK
    BK -. BookingConfirmed .-> NOTI[notification]
    PART[partner] --> CAT & INV & BK
    ADM[admin] --> BK
  end
  M & W & B --> API
  API --> PG[(PostgreSQL)]
  API --> R[(Redis)]
  PAY <--> GW[Sandbox gateway / VNPay]
  NOTI --> MAIL[SMTP · Mailpit]
  classDef c fill:#E6F5F4,stroke:#00988F
```

Details: [docs/architecture.md](docs/architecture.md) · Booking state machine: [docs/domain/booking-lifecycle.md](docs/domain/booking-lifecycle.md) ·
Decisions: [docs/adr](docs/adr) · Roadmap: [docs/roadmap.md](docs/roadmap.md)

## Tech stack

**Backend** Java 21 (virtual threads) · Spring Boot 4 · Spring Modulith · Spring Security (JWT RS256, OAuth2 resource server) ·
Spring Data JPA / Hibernate 7 · JdbcClient · Flyway · PostgreSQL 17 · Redis · springdoc-openapi · Micrometer/Prometheus
**Testing** JUnit 5 · AssertJ · Testcontainers · Spring Modulith tests · JaCoCo (unit + integration coverage merged)
**Frontend** Next.js 16 (website) · React 19 + Vite (Extranet/Admin) · Expo SDK 58 + Expo Router (mobile) · TypeScript · TanStack Query · typed client generated from OpenAPI
**Ops** Docker (layered, non-root image) · Docker Compose · GitHub Actions · Dependabot

## Run it locally

Prerequisites: Java 21, Docker. (Node 22 + pnpm for the front-ends.)

```bash
docker compose --profile app up -d --build     # Postgres, Redis, Mailpit and the API with demo data
open http://localhost:8080/swagger-ui.html      # API explorer
open http://localhost:8035                      # Mailpit: see booking e-mails
```

Or run the API from source (hot reload in your IDE):

```bash
docker compose up -d
cd apps/api && ./mvnw spring-boot:run -Dspring-boot.run.profiles=dev
```

Demo accounts, password `Vivu@2026` (demo only):

| Role | Email |
|---|---|
| Customer | `customer@vivu.test` |
| Partner (owns Terracotta Đà Lạt & Pine Hill) | `partner@vivu.test` |
| Admin | `admin@vivu.test` |

### Try the booking flow with curl
```bash
API=http://localhost:8080
TOKEN=$(curl -s -X POST $API/api/v1/auth/login -H 'Content-Type: application/json' \
  -d '{"email":"customer@vivu.test","password":"Vivu@2026"}' | jq -r .accessToken)
curl -s "$API/api/v1/catalog/properties?q=da%20lat&checkIn=2027-01-15&checkOut=2027-01-17" | jq '.items[].name'
# then POST /api/v1/bookings (with Idempotency-Key), POST /api/v1/bookings/{code}/payments,
# open the returned redirectUrl, click "Thanh toán thành công", and GET /api/v1/bookings/{code} -> CONFIRMED
```

## Tests

```bash
cd apps/api
./mvnw test     # unit + architecture tests, no Docker
./mvnw verify   # + integration tests on real Postgres/Redis containers; coverage in target/site/jacoco
```

Current suite: 42 tests (unit, architecture, integration), **86% instruction coverage**, including concurrency races and failure-injection tests for the flight saga.

## Design

Product and UI were designed first in Figma: design system (tokens, ~65 components), 52 mobile screens,
21 website pages, 9 Extranet and 9 Admin screens, plus user flows. Screens are referenced by frame name in PRs.

## Project docs

| | |
|---|---|
| [AGENTS.md](AGENTS.md) | How to work in this repo (for AI agents and humans) |
| [docs/architecture.md](docs/architecture.md) | Modules, dependencies, data, cross-cutting concerns |
| [docs/adr/](docs/adr) | Architecture Decision Records |
| [docs/local-development.md](docs/local-development.md) | Ports, profiles, troubleshooting |
| [docs/testing.md](docs/testing.md) | Test strategy |
| [docs/roadmap.md](docs/roadmap.md) | Milestones and status |
| [CONTRIBUTING.md](CONTRIBUTING.md) · [SECURITY.md](SECURITY.md) | Workflow and security policy |
