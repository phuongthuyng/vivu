package com.vivu.booking;

import java.util.EnumSet;
import java.util.Set;

/** Booking lifecycle. Allowed transitions are enforced here, in one place. See docs/domain/booking-lifecycle.md. */
public enum BookingStatus {
    PENDING_PAYMENT,
    CONFIRMED,
    CANCELLED,
    EXPIRED,
    COMPLETED;

    public Set<BookingStatus> next() {
        return switch (this) {
            case PENDING_PAYMENT -> EnumSet.of(CONFIRMED, CANCELLED, EXPIRED);
            case CONFIRMED -> EnumSet.of(CANCELLED, COMPLETED);
            case CANCELLED, EXPIRED, COMPLETED -> EnumSet.noneOf(BookingStatus.class);
        };
    }

    public boolean canTransitionTo(BookingStatus target) {
        return next().contains(target);
    }
}
