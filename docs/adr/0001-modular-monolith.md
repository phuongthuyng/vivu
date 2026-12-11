# 0001. Modular monolith with Spring Modulith

- Status: Accepted
- Date: 2026-12-12

## Context
Vivu has several business capabilities (identity, catalog, inventory, booking, payment, partner tools, admin) that
change at different speeds. The team is small, the traffic is moderate, and booking requires strong consistency between
inventory and bookings.

## Decision
Build one Spring Boot application split into modules by business capability. Spring Modulith verifies on every build
that modules only use each other's public API (root package) and that there are no cycles. Asynchronous collaboration
uses domain events with a persistent event publication registry.

## Consequences
- Local transactions where consistency matters (hold + booking in one transaction).
- One deployable, one database, cheap to run; no service mesh, no distributed tracing required to debug a booking.
- Boundaries are explicit, so a module (e.g. `payment` or `notification`) can be extracted into a service later by
  replacing in-process events with a broker (Kafka) — the event classes already form the contract.
- Discipline is enforced by tests rather than by network boundaries.

## Alternatives considered
- **Microservices from day one** — distributed transactions (sagas) for every booking, more infrastructure, slower to
  build; benefits (independent scaling/teams) are not needed yet.
- **Unstructured monolith** — fastest initially, but boundaries erode and extraction becomes impossible.
