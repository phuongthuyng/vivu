# 0005. Money as long VND; UTC instants and Vietnam-local stay dates

- Status: Accepted
- Date: 2026-12-12

## Decision
- Amounts are `long` / `BIGINT` in đồng. VND has no minor unit in practice, so no decimals and no floating point.
  Rounding happens once, explicitly (taxes rounded half-up to whole đồng). Provider-specific scaling (VNPay ×100)
  stays inside the adapter.
- Points in time are `Instant` / `TIMESTAMPTZ` stored in UTC; the JDBC time zone is pinned to UTC.
- Hotel nights are calendar dates (`LocalDate` / `DATE`) interpreted in `Asia/Ho_Chi_Minh`; "today" for validation is
  computed in that zone (`StayDates`).
- Code never calls `Instant.now()`; it uses an injected `Clock`, which makes time-dependent logic testable.

## Consequences
No rounding drift between subtotal, taxes and refunds; no "booked the wrong night" bugs around midnight UTC (07:00 in Vietnam).
