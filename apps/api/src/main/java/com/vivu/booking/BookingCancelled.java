package com.vivu.booking;

import java.util.UUID;

public record BookingCancelled(UUID bookingId, String code, String guestName, String guestEmail,
                               String propertyName, long refundAmount, String reason) {
}
