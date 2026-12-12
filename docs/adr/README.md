# Architecture Decision Records

Short documents that capture an important decision, its context and its consequences, so that future readers
(and interviewers) understand *why*, not just *what*. Format: [Michael Nygard's template](0000-template.md).

| # | Decision | Status |
|---|---|---|
| [0001](0001-modular-monolith.md) | Modular monolith with Spring Modulith instead of microservices | Accepted |
| [0002](0002-inventory-holds.md) | Inventory holds with ordered row locks and conditional updates | Accepted |
| [0003](0003-payment-events-outbox.md) | Payment outcome via domain events + transactional outbox | Accepted |
| [0004](0004-simulated-suppliers.md) | Simulate suppliers that require commercial contracts | Accepted |
| [0005](0005-money-and-time.md) | Money as long VND; UTC instants and Vietnam-local stay dates | Accepted |
| [0006](0006-flight-booking-saga.md) | Flight booking as a saga with compensation | Accepted |
