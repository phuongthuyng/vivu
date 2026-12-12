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

    /** Aggregates over bookings created in [from, to). {@code propertyIds == null} means all properties. */
    Stats stats(Collection<UUID> propertyIds, Instant from, Instant to);

    /** One point per Vietnam-local day in [from, toInclusive], days without bookings included as zero. */
    List<DailyRevenue> dailyRevenue(Collection<UUID> propertyIds, LocalDate from, LocalDate toInclusive);

    /** Confirmed stays starting in [from, toInclusive], earliest first. */
    List<BookingSummary> arrivals(Collection<UUID> propertyIds, LocalDate from, LocalDate toInclusive, int limit);

    /**
     * @param grossRevenue sum of totals of bookings that were paid (confirmed, completed, or cancelled after payment)
     * @param refunds      sum of refunded amounts
     */
    record Stats(long bookings, long confirmed, long pendingPayment, long cancelled, long expired,
                 long grossRevenue, long refunds) {
        public long netRevenue() {
            return grossRevenue - refunds;
        }
    }

    record DailyRevenue(LocalDate date, long bookings, long revenue) {
    }

    record Page(List<BookingSummary> items, int page, int size, long total) {
    }

    record BookingSummary(UUID id, String code, BookingStatus status, UUID propertyId, String propertyName,
                          String roomTypeName, LocalDate checkIn, LocalDate checkOut, int rooms, int guests,
                          String guestName, String guestPhone, long total, Long refundAmount, Instant createdAt) {
    }
}
