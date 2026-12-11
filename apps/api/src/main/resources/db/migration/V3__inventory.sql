-- Inventory module: per-night allotment and price for every room type, plus temporary holds.
-- Money is stored as BIGINT VND (no fractional units, never floating point).
CREATE TABLE room_inventory (
    room_type_id UUID    NOT NULL,
    stay_date    DATE    NOT NULL,
    total_rooms  INTEGER NOT NULL CHECK (total_rooms >= 0),
    held_rooms   INTEGER NOT NULL DEFAULT 0 CHECK (held_rooms >= 0),
    sold_rooms   INTEGER NOT NULL DEFAULT 0 CHECK (sold_rooms >= 0),
    price        BIGINT  NOT NULL CHECK (price >= 0),
    closed       BOOLEAN NOT NULL DEFAULT FALSE,
    PRIMARY KEY (room_type_id, stay_date),
    -- The database itself refuses to oversell, even if application code has a bug.
    CONSTRAINT ck_room_inventory_no_oversell CHECK (held_rooms + sold_rooms <= total_rooms)
);

CREATE TABLE inventory_holds (
    id           UUID PRIMARY KEY,
    room_type_id UUID        NOT NULL,
    check_in     DATE        NOT NULL,
    check_out    DATE        NOT NULL,
    rooms        INTEGER     NOT NULL CHECK (rooms > 0),
    status       VARCHAR(20) NOT NULL,
    reference    VARCHAR(40) NOT NULL,
    expires_at   TIMESTAMPTZ NOT NULL,
    created_at   TIMESTAMPTZ NOT NULL DEFAULT now(),
    CHECK (check_out > check_in)
);
CREATE INDEX ix_inventory_holds_expiry ON inventory_holds (expires_at) WHERE status = 'HELD';
