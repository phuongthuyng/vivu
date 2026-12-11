# 0002. Inventory holds with ordered row locks and conditional updates

- Status: Accepted
- Date: 2026-12-12

## Context
Rooms are sold per night. A booking for N nights must reserve every night atomically. Popular dates (Tết, Christmas)
see many concurrent attempts for the last rooms. Overselling is the worst failure a booking platform can have.

## Decision
`room_inventory` stores `total_rooms`, `held_rooms`, `sold_rooms`, `price`, `closed` per room type and night.
A hold runs inside the booking transaction:
1. `SELECT … ORDER BY stay_date FOR UPDATE` locks the nights **in date order**, so overlapping holds queue instead of
   deadlocking.
2. `UPDATE … SET held_rooms = held_rooms + n WHERE … AND total_rooms - held_rooms - sold_rooms >= n`.
3. If fewer rows than nights were updated, throw → the whole transaction (including partial updates) rolls back.
A `CHECK (held_rooms + sold_rooms <= total_rooms)` constraint is the last line of defence.
Holds expire after 15 minutes; confirmation moves rooms from held to sold.

## Consequences
- Proven by `InventoryConcurrencyIT`: 200 concurrent customers, 5 rooms, overlapping ranges → exactly 5 holds.
- Contention is per room type and night, which is the natural unit; unrelated bookings never block each other.
- Plain SQL (`JdbcClient`) is used here deliberately so the locking behaviour is explicit and reviewable.

## Alternatives considered
- **Optimistic locking with retries** — wastes work and degrades badly under the exact hot-spot load we care about.
- **Redis counters** — fast, but then the source of truth is split between Redis and Postgres.
- **Serializable isolation** — correct but causes many serialization failures and retries on hot dates.
