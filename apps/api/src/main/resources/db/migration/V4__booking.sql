-- Booking module: the booking aggregate with a price/policy snapshot taken at booking time.
CREATE TABLE bookings (
    id                      UUID PRIMARY KEY,
    code                    VARCHAR(12)  NOT NULL UNIQUE,
    user_id                 UUID         NOT NULL,
    idempotency_key         VARCHAR(80)  NOT NULL,
    property_id             UUID         NOT NULL,
    room_type_id            UUID         NOT NULL,
    property_name           VARCHAR(160) NOT NULL,
    room_type_name          VARCHAR(120) NOT NULL,
    check_in                DATE         NOT NULL,
    check_out               DATE         NOT NULL,
    rooms                   INTEGER      NOT NULL,
    guests                  INTEGER      NOT NULL,
    guest_name              VARCHAR(120) NOT NULL,
    guest_email             VARCHAR(255) NOT NULL,
    guest_phone             VARCHAR(20)  NOT NULL,
    special_requests        VARCHAR(500),
    subtotal                BIGINT       NOT NULL,
    taxes                   BIGINT       NOT NULL,
    total                   BIGINT       NOT NULL,
    currency                VARCHAR(3)    NOT NULL DEFAULT 'VND',
    status                  VARCHAR(30)  NOT NULL,
    hold_id                 UUID         NOT NULL,
    expires_at              TIMESTAMPTZ  NOT NULL,
    free_cancellation_until TIMESTAMPTZ,
    created_at              TIMESTAMPTZ  NOT NULL DEFAULT now(),
    confirmed_at            TIMESTAMPTZ,
    cancelled_at            TIMESTAMPTZ,
    cancellation_reason     VARCHAR(255),
    refund_amount           BIGINT,
    version                 BIGINT       NOT NULL DEFAULT 0,
    CONSTRAINT ux_bookings_idempotency UNIQUE (user_id, idempotency_key)
);
CREATE INDEX ix_bookings_user ON bookings (user_id, created_at DESC);
CREATE INDEX ix_bookings_property ON bookings (property_id, check_in);
CREATE INDEX ix_bookings_pending_expiry ON bookings (expires_at) WHERE status = 'PENDING_PAYMENT';
