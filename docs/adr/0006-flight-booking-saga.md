# 0006. Flight booking as a saga with compensation

- Status: Accepted
- Date: 2026-12-13

## Context
Flights are not our inventory: the airline (through a GDS) owns seats and prices. Prices change between search and
booking, seats are reserved in a PNR with a ticketing time limit, and tickets are issued only after payment. Each step
is a remote call that can be slow, fail transiently, or be rejected. There is no distributed transaction across
Vivu, the payment provider and the airline.

## Decision
Model the booking as a saga of local steps, each with a compensation:

| Step | On failure |
|---|---|
| 1. Re-price the offer | Price differs → 409 `FARE_CHANGED` with the new price; customer must accept explicitly |
| 2. Hold seats (create PNR) | Nothing to undo |
| 3. Customer pays (payment module, outbox event) | Unpaid order expires → PNR cancelled |
| 4. Issue tickets | Airline rejects → cancel PNR, refund in full, order `TICKETING_FAILED` |

- Supplier calls go through the `FlightSupplier` port. Transient errors (`SupplierUnavailableException`) are retried
  with exponential backoff using Spring Framework's built-in `RetryTemplate`; business rejections are never retried.
  A persistent outage surfaces as `503 SUPPLIER_UNAVAILABLE`.
- The default adapter is a GDS simulator (ADR-0004) with tunable latency, error rate, fare-change rate and ticketing
  failure rate, so every branch above is reachable in demos and covered by `FlightIT` deterministically.
- Refund rules by fare family: SAVER non-refundable, FLEX minus 300.000đ per passenger, BUSINESS full refund.

## Consequences
- The customer is never charged a price they did not see, and never charged for a ticket that was not issued.
- A real GDS/NDC adapter (e.g. Amadeus Self-Service test API) replaces only the adapter.
- Ticketing currently runs inside the payment-event listener; with a real supplier this should move to its own
  retryable job so a slow airline does not hold a database transaction open.
