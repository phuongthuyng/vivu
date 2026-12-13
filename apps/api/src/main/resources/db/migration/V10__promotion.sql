-- Promotion module: voucher codes with usage limits; one redemption per customer per code.
CREATE TABLE vouchers (
    code           VARCHAR(20)  PRIMARY KEY,
    title          VARCHAR(160) NOT NULL,
    description    VARCHAR(300) NOT NULL,
    product        VARCHAR(20)  NOT NULL,           -- HOTEL, BUS, TRAIN, FLIGHT or ALL
    discount_type  VARCHAR(10)  NOT NULL,           -- PERCENT or FIXED
    discount_value BIGINT       NOT NULL CHECK (discount_value > 0),
    max_discount   BIGINT,
    min_order      BIGINT       NOT NULL DEFAULT 0,
    valid_from     TIMESTAMPTZ  NOT NULL,
    valid_to       TIMESTAMPTZ  NOT NULL,
    usage_limit    INTEGER      NOT NULL,
    used_count     INTEGER      NOT NULL DEFAULT 0,
    active         BOOLEAN      NOT NULL DEFAULT TRUE,
    CHECK (used_count >= 0 AND used_count <= usage_limit)
);

CREATE TABLE voucher_redemptions (
    id           UUID PRIMARY KEY,
    code         VARCHAR(20) NOT NULL REFERENCES vouchers (code),
    user_id      UUID        NOT NULL,
    reference_id UUID        NOT NULL UNIQUE,
    discount     BIGINT      NOT NULL,
    created_at   TIMESTAMPTZ NOT NULL DEFAULT now(),
    CONSTRAINT ux_voucher_once_per_user UNIQUE (code, user_id)
);
