package com.vivu.inventory;

import java.time.Instant;
import java.time.LocalDate;
import java.util.Collection;
import java.util.List;
import java.util.Map;
import java.util.UUID;

/** Public API of the inventory module. */
public interface InventoryApi {

    /** Availability and total price for each room type over [checkIn, checkOut). Never reserves anything. */
    Map<UUID, Quote> quote(Collection<UUID> roomTypeIds, LocalDate checkIn, LocalDate checkOut, int rooms);

    /**
     * Atomically reserves {@code rooms} rooms for every night, or nothing at all.
     *
     * @throws RoomUnavailableException if any night is closed or sold out
     */
    Hold hold(UUID roomTypeId, LocalDate checkIn, LocalDate checkOut, int rooms, Instant expiresAt, String reference);

    /** Turns a hold into sold rooms. Returns {@code false} if the hold is no longer active (e.g. expired). */
    boolean confirm(UUID holdId);

    /** Gives rooms back, whether they were held or already sold. Idempotent. */
    void release(UUID holdId);

    List<NightlyRate> calendar(UUID roomTypeId, LocalDate from, LocalDate toInclusive);

    /** Bulk-edit price / allotment / stop-sell for a date range. Null fields are left unchanged. */
    void updateRates(UUID roomTypeId, LocalDate from, LocalDate toInclusive, Long price, Integer totalRooms, Boolean closed);

    /** Room-nights sold vs. offered (open, non-closed nights) over [from, toExclusive). */
    Occupancy occupancy(Collection<UUID> roomTypeIds, LocalDate from, LocalDate toExclusive);

    record Occupancy(long roomNightsSold, long roomNightsOffered) {
        public int percent() {
            return roomNightsOffered == 0 ? 0 : (int) Math.round(100.0 * roomNightsSold / roomNightsOffered);
        }
    }

    record Quote(UUID roomTypeId, boolean available, int availableRooms, long totalPrice, long averageNightlyPrice) {
    }

    record Hold(UUID holdId, long totalPrice) {
    }

    record NightlyRate(LocalDate date, long price, int totalRooms, int heldRooms, int soldRooms, boolean closed) {
        public int availableRooms() {
            return closed ? 0 : Math.max(0, totalRooms - heldRooms - soldRooms);
        }
    }
}
