package com.vivu.transport.internal;

import com.vivu.shared.error.ApiException;
import java.sql.Timestamp;
import java.time.Instant;
import java.util.Collection;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import org.springframework.http.HttpStatus;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Propagation;
import org.springframework.transaction.annotation.Transactional;

/**
 * Seat-level holds. Same discipline as hotel inventory (ADR-0002): lock rows in a fixed order, update
 * conditionally, all-or-nothing. Holds expire lazily: a seat HELD past {@code held_until} counts as free, so no
 * sweeper is needed for correctness.
 */
@Component
class SeatInventory {

    private final JdbcClient jdbc;

    SeatInventory(JdbcClient jdbc) {
        this.jdbc = jdbc;
    }

    /** @return total price of the held seats */
    @Transactional(propagation = Propagation.MANDATORY)
    long hold(UUID tripId, List<String> seats, String ref, Instant until, Instant now) {
        jdbc.sql("SELECT seat_no FROM transport_seats WHERE trip_id = :trip AND seat_no IN (:seats) ORDER BY seat_no FOR UPDATE")
                .param("trip", tripId).param("seats", seats).query(String.class).list();
        int updated = jdbc.sql("""
                        UPDATE transport_seats SET status = 'HELD', hold_ref = :ref, held_until = :until
                        WHERE trip_id = :trip AND seat_no IN (:seats)
                          AND (status = 'AVAILABLE' OR (status = 'HELD' AND held_until < :now))
                        """)
                .param("ref", ref).param("until", Timestamp.from(until)).param("trip", tripId).param("seats", seats)
                .param("now", Timestamp.from(now))
                .update();
        if (updated != seats.size()) {
            // Throwing rolls back the seats that were taken by this statement.
            throw new ApiException(HttpStatus.CONFLICT, "SEAT_UNAVAILABLE",
                    "Ghế bạn chọn vừa có người đặt, vui lòng chọn ghế khác", Map.of("seats", seats));
        }
        return jdbc.sql("SELECT coalesce(sum(price), 0) FROM transport_seats WHERE trip_id = :trip AND seat_no IN (:seats)")
                .param("trip", tripId).param("seats", seats).query(Long.class).single();
    }

    /** Held → sold, all seats or none. False if part of the hold was lost (expired and re-sold to someone else). */
    @Transactional(propagation = Propagation.MANDATORY)
    boolean confirm(UUID tripId, String ref, int expectedSeats) {
        int stillHeld = jdbc.sql("""
                        SELECT seat_no FROM transport_seats
                        WHERE trip_id = :trip AND hold_ref = :ref AND status = 'HELD'
                        ORDER BY seat_no FOR UPDATE
                        """)
                .param("trip", tripId).param("ref", ref).query(String.class).list().size();
        if (stillHeld != expectedSeats) {
            return false;
        }
        jdbc.sql("UPDATE transport_seats SET status = 'SOLD', held_until = NULL WHERE trip_id = :trip AND hold_ref = :ref")
                .param("trip", tripId).param("ref", ref).update();
        return true;
    }

    @Transactional(propagation = Propagation.MANDATORY)
    void release(UUID tripId, String ref) {
        jdbc.sql("""
                        UPDATE transport_seats SET status = 'AVAILABLE', hold_ref = NULL, held_until = NULL
                        WHERE trip_id = :trip AND hold_ref = :ref
                        """)
                .param("trip", tripId).param("ref", ref).update();
    }

    boolean allBelongToTrip(UUID tripId, Collection<String> seats) {
        Integer n = jdbc.sql("SELECT count(*) FROM transport_seats WHERE trip_id = :trip AND seat_no IN (:seats)")
                .param("trip", tripId).param("seats", seats).query(Integer.class).single();
        return n == seats.size();
    }
}
