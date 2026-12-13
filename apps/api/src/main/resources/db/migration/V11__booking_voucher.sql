-- Booking: discount from a voucher is part of the price snapshot.
ALTER TABLE bookings ADD COLUMN voucher_code VARCHAR(20);
ALTER TABLE bookings ADD COLUMN discount BIGINT NOT NULL DEFAULT 0;
