# 0004. Simulate suppliers that require commercial contracts

- Status: Accepted
- Date: 2026-12-12

## Context
Selling flights needs an IATA agency licence and a GDS contract (Amadeus, Sabre); train tickets need an agreement with
the national railway; live card/QR payments need a registered merchant. A portfolio project cannot obtain these, but it
should still behave like the real thing.

## Decision
Every external supplier sits behind a port (interface) inside its module, with:
- a **simulated adapter** that behaves realistically (latency, failures, signed callbacks, provider references), used by
  default; and
- a **real adapter** where a free sandbox exists (VNPay sandbox, Amadeus Self-Service test API), enabled by config.

The first example is payments: `SandboxGateway` (hosted checkout page + HMAC-SHA256 callbacks) and `VnPayGateway`
(HMAC-SHA512, v2.1.0), selected per payment method.

## Consequences
- End-to-end flows are demoable and testable without accounts or money.
- The interfaces are shaped by real provider APIs, so a real integration replaces only the adapter.
- Simulated data must be clearly labelled in the UI ("SANDBOX") to avoid misleading anyone.
