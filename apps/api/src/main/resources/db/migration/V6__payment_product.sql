-- Payments serve several products now (hotel, bus, train, flight); events are routed by this column.
ALTER TABLE payments ADD COLUMN product VARCHAR(20) NOT NULL DEFAULT 'HOTEL';
ALTER TABLE payments ALTER COLUMN product DROP DEFAULT;
