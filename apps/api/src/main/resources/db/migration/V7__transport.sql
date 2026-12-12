-- Transport module: bus and train trips with seat-level inventory, and ticket orders.
CREATE TABLE transport_operators (
    id           UUID PRIMARY KEY,
    name         VARCHAR(120) NOT NULL,
    kind         VARCHAR(10)  NOT NULL,
    rating       NUMERIC(2, 1),
    review_count INTEGER      NOT NULL DEFAULT 0
);

CREATE TABLE transport_trips (
    id                  UUID PRIMARY KEY,
    operator_id         UUID         NOT NULL REFERENCES transport_operators (id),
    kind                VARCHAR(10)  NOT NULL,
    code                VARCHAR(12)  NOT NULL,
    origin_slug         VARCHAR(60)  NOT NULL,
    origin_city         VARCHAR(80)  NOT NULL,
    origin_station      VARCHAR(160) NOT NULL,
    destination_slug    VARCHAR(60)  NOT NULL,
    destination_city    VARCHAR(80)  NOT NULL,
    destination_station VARCHAR(160) NOT NULL,
    departs_at          TIMESTAMPTZ  NOT NULL,
    arrives_at          TIMESTAMPTZ  NOT NULL,
    vehicle             VARCHAR(80)  NOT NULL,
    CHECK (arrives_at > departs_at)
);
CREATE INDEX ix_transport_trips_search ON transport_trips (kind, origin_slug, destination_slug, departs_at);

-- One row per seat/berth. A seat is free when AVAILABLE, or HELD with an expired hold (lazy expiry).
CREATE TABLE transport_seats (
    trip_id    UUID        NOT NULL REFERENCES transport_trips (id) ON DELETE CASCADE,
    seat_no    VARCHAR(8)  NOT NULL,
    section    VARCHAR(40) NOT NULL,
    seat_class VARCHAR(40) NOT NULL,
    position   INTEGER     NOT NULL,
    price      BIGINT      NOT NULL CHECK (price > 0),
    status     VARCHAR(10) NOT NULL DEFAULT 'AVAILABLE',
    hold_ref   VARCHAR(20),
    held_until TIMESTAMPTZ,
    PRIMARY KEY (trip_id, seat_no),
    CHECK ((status = 'AVAILABLE') = (hold_ref IS NULL))
);

CREATE TABLE transport_orders (
    id                  UUID PRIMARY KEY,
    code                VARCHAR(12)  NOT NULL UNIQUE,
    user_id             UUID         NOT NULL,
    idempotency_key     VARCHAR(80)  NOT NULL,
    trip_id             UUID         NOT NULL,
    kind                VARCHAR(10)  NOT NULL,
    operator_name       VARCHAR(120) NOT NULL,
    trip_code           VARCHAR(12)  NOT NULL,
    route               VARCHAR(200) NOT NULL,
    departs_at          TIMESTAMPTZ  NOT NULL,
    arrives_at          TIMESTAMPTZ  NOT NULL,
    seats               VARCHAR(200) NOT NULL,
    passenger_name      VARCHAR(120) NOT NULL,
    passenger_phone     VARCHAR(20)  NOT NULL,
    passenger_email     VARCHAR(255) NOT NULL,
    total               BIGINT       NOT NULL,
    status              VARCHAR(20)  NOT NULL,
    expires_at          TIMESTAMPTZ  NOT NULL,
    created_at          TIMESTAMPTZ  NOT NULL,
    confirmed_at        TIMESTAMPTZ,
    cancelled_at        TIMESTAMPTZ,
    refund_amount       BIGINT,
    version             BIGINT       NOT NULL DEFAULT 0,
    CONSTRAINT ux_transport_orders_idempotency UNIQUE (user_id, idempotency_key)
);
CREATE INDEX ix_transport_orders_user ON transport_orders (user_id, created_at DESC);
CREATE INDEX ix_transport_orders_pending ON transport_orders (expires_at) WHERE status = 'PENDING_PAYMENT';
