# 0003. Payment outcome via domain events + transactional outbox

- Status: Accepted
- Date: 2026-12-12

## Context
When a provider reports a successful payment, the booking must be confirmed, rooms moved from held to sold, and an
e-mail sent. If the app crashes between "payment marked succeeded" and "booking confirmed", money would be taken for an
unconfirmed booking. Providers also retry callbacks, and the browser return may race the server-to-server IPN.

## Decision
- The payment module verifies the signature and amount, updates the payment idempotently (only `PENDING` changes), and
  publishes `PaymentSucceeded` **in the same transaction**.
- Spring Modulith's event publication registry stores the event in the database with that transaction (outbox) and
  delivers it after commit to `@ApplicationModuleListener`s, each in its own transaction. Incomplete publications are
  re-submitted on restart.
- Listeners are idempotent (a confirmed booking ignores duplicate events).

## Consequences
- At-least-once delivery with idempotent consumers gives an exactly-once *effect*.
- The payment module has no dependency on bookings; any future product (flights, buses) can reuse it.
- Moving to Kafka later means externalising the same events (Spring Modulith supports this) without changing producers.

## Alternatives considered
- **Synchronous call from payment to booking** — creates a dependency cycle and couples failure modes.
- **Kafka now** — adds a broker to operate before there is a second consumer process that needs it.
