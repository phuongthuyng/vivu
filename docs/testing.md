# Testing strategy

| Layer | What | Tooling | Runs in |
|---|---|---|---|
| Unit | Pure domain rules: pricing, state machine, signatures, normalisation | JUnit 5, AssertJ | `./mvnw test` |
| Architecture | Module boundaries, no cycles; generates module diagrams | Spring Modulith `ApplicationModules.verify()` | `./mvnw test` |
| Integration (`*IT`) | Whole app on a random port, real PostgreSQL + Redis, black-box over HTTP | Testcontainers, `java.net.http` | `./mvnw verify` |
| Concurrency | 200 parallel holds on 5 rooms with overlapping date ranges | virtual threads | `InventoryConcurrencyIT` |
| Front-end (roadmap) | Components, then Playwright E2E against the compose stack | Vitest, Playwright | CI |
| Load (roadmap) | Search and booking under load, p95 latency budget | k6 | manual / nightly |

Principles
- Test behaviour through public APIs (HTTP or module API), not private methods.
- Integration tests use the same migrations and demo seed as local dev, so the seed is tested too.
- No mocks of our own database: Postgres-specific behaviour (locking, `unaccent`, constraints) is the point.
- Coverage from unit and integration runs is merged by JaCoCo (`target/site/jacoco`). Current: 83% instructions.
