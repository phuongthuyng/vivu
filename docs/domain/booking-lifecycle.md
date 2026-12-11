# Booking lifecycle

```mermaid
stateDiagram-v2
  [*] --> PENDING_PAYMENT: create (rooms held 15 min)
  PENDING_PAYMENT --> CONFIRMED: PaymentSucceeded & hold still active
  PENDING_PAYMENT --> EXPIRED: hold window passed (expiry job)
  PENDING_PAYMENT --> CANCELLED: customer cancels before paying
  CONFIRMED --> CANCELLED: customer cancels (refund per policy)
  CONFIRMED --> COMPLETED: after check-out (roadmap)
  EXPIRED --> [*]
  CANCELLED --> [*]
  COMPLETED --> [*]
```

Transitions are defined once in `BookingStatus#next()` and enforced by `Booking#transitionTo`.

## Invariants
1. **No overselling.** For every night: `held_rooms + sold_rooms ≤ total_rooms` (application logic *and* a DB CHECK).
2. **All-or-nothing holds.** A multi-night hold reserves every night or none.
3. **Exactly-once effect of payments.** Callbacks may arrive many times (provider retries, browser return racing IPN);
   only the first one changes state. Amount and signature are verified before anything else.
4. **Money follows the room.** If a payment arrives for a booking that is no longer `PENDING_PAYMENT` (expired or
   cancelled), the booking records it and the payment is refunded automatically.
5. **Snapshots.** Property/room names, price breakdown and the free-cancellation deadline are copied into the booking.

## Cancellation & refund policy
- Before payment: cancel freely, rooms released, nothing to refund.
- After payment, before `freeCancellationUntil` (check-in time minus the property's free-cancellation hours): 100% refund.
- After the deadline but before check-in day: 50% refund.
- From check-in day: not cancellable online (support handles it).

## Holds and expiry
- Hold TTL: `vivu.booking.hold-ttl` (15 min). The booking's `expiresAt` equals the hold's.
- `BookingExpiryJob` runs every minute, claims up to 100 overdue bookings with `FOR UPDATE SKIP LOCKED`, marks them
  `EXPIRED` and releases their holds.
- `AbandonedHoldSweeper` (inventory) is a safety net for holds without a booking, 30 min after expiry.
