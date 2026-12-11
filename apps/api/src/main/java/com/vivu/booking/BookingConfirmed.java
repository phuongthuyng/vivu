package com.vivu.booking;

import java.time.LocalDate;
import java.util.UUID;

public record BookingConfirmed(UUID bookingId, String code, UUID userId, String guestName, String guestEmail,
                               String propertyName, String roomTypeName, LocalDate checkIn, LocalDate checkOut,
                               int rooms, long total) {
}
