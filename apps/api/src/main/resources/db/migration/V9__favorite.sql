-- Favorite module: properties a customer saved ("Đã lưu").
CREATE TABLE favorites (
    user_id     UUID        NOT NULL,
    property_id UUID        NOT NULL,
    created_at  TIMESTAMPTZ NOT NULL DEFAULT now(),
    PRIMARY KEY (user_id, property_id)
);
