-- Payment module: one row per payment attempt. Provider callbacks are idempotent on status.
CREATE TABLE payments (
    id              UUID PRIMARY KEY,
    reference_id    UUID         NOT NULL,
    reference_code  VARCHAR(40)  NOT NULL,
    amount          BIGINT       NOT NULL CHECK (amount > 0),
    currency        VARCHAR(3)    NOT NULL DEFAULT 'VND',
    method          VARCHAR(20)  NOT NULL,
    status          VARCHAR(20)  NOT NULL,
    return_url      VARCHAR(500) NOT NULL,
    provider_txn_id VARCHAR(80),
    failure_reason  VARCHAR(255),
    refunded_amount BIGINT       NOT NULL DEFAULT 0,
    created_at      TIMESTAMPTZ  NOT NULL DEFAULT now(),
    paid_at         TIMESTAMPTZ,
    version         BIGINT       NOT NULL DEFAULT 0
);
CREATE INDEX ix_payments_reference ON payments (reference_id);
