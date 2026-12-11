package com.vivu.booking;

import java.time.Instant;
import java.time.LocalDate;
import java.util.Collection;
import java.util.List;
import java.util.UUID;

/** Read-side API used by the partner Extranet and the Admin console. */
public interface BookingQueries {

    /**
     * @param propertyIds restrict to these properties, or {@code null} for all (admin only)
     * @param status      optional status filter
     * @param text        optional search on booking code or guest name
     */
    Page search(Collection<UUID> propertyIds, BookingStatus status, String text, int page, int size);

    record Page(List<BookingSummary> items, int page, int size, long total) {
    }

    record BookingSummary(UUID id, String code, BookingStatus status, UUID propertyId, String propertyName,
                          String roomTypeName, LocalDate checkIn, LocalDate checkOut, int rooms, int guests,
                          String guestName, String guestPhone, long total, Long refundAmount, Instant createdAt) {
    }
}
