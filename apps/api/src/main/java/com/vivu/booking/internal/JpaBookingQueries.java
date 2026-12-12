package com.vivu.booking.internal;

import com.vivu.booking.BookingQueries;
import com.vivu.booking.BookingStatus;
import jakarta.persistence.criteria.Predicate;
import java.util.ArrayList;
import java.util.Collection;
import java.util.List;
import java.util.UUID;
import java.sql.Timestamp;
import java.time.Instant;
import java.time.LocalDate;
import org.springframework.data.domain.PageRequest;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.data.domain.Sort;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@Transactional(readOnly = true)
class JpaBookingQueries implements BookingQueries {

    /** Bookings that were paid at some point: confirmed, completed, or cancelled with a refund record. */
    private static final String PAID = "(status IN ('CONFIRMED','COMPLETED') OR (status = 'CANCELLED' AND confirmed_at IS NOT NULL))";

    private final BookingRepository bookings;
    private final JdbcClient jdbc;

    JpaBookingQueries(BookingRepository bookings, JdbcClient jdbc) {
        this.bookings = bookings;
        this.jdbc = jdbc;
    }

    @Override
    public Stats stats(Collection<UUID> propertyIds, Instant from, Instant to) {
        if (propertyIds != null && propertyIds.isEmpty()) {
            return new Stats(0, 0, 0, 0, 0, 0, 0);
        }
        var sql = jdbc.sql("""
                        SELECT count(*)                                                AS bookings,
                               count(*) FILTER (WHERE status = 'CONFIRMED')             AS confirmed,
                               count(*) FILTER (WHERE status = 'PENDING_PAYMENT')       AS pending,
                               count(*) FILTER (WHERE status = 'CANCELLED')             AS cancelled,
                               count(*) FILTER (WHERE status = 'EXPIRED')               AS expired,
                               coalesce(sum(total) FILTER (WHERE %s), 0)                AS gross,
                               coalesce(sum(refund_amount), 0)                          AS refunds
                        FROM bookings
                        WHERE created_at >= :from AND created_at < :to %s
                        """.formatted(PAID, propertyFilter(propertyIds)))
                .param("from", Timestamp.from(from)).param("to", Timestamp.from(to));
        if (propertyIds != null) {
            sql = sql.param("ids", propertyIds);
        }
        return sql.query((rs, i) -> new Stats(rs.getLong("bookings"), rs.getLong("confirmed"), rs.getLong("pending"),
                rs.getLong("cancelled"), rs.getLong("expired"), rs.getLong("gross"), rs.getLong("refunds"))).single();
    }

    @Override
    public List<DailyRevenue> dailyRevenue(Collection<UUID> propertyIds, LocalDate from, LocalDate toInclusive) {
        if (propertyIds != null && propertyIds.isEmpty()) {
            return List.of();
        }
        var sql = jdbc.sql("""
                        SELECT d::date AS day,
                               count(b.id)                                      AS bookings,
                               coalesce(sum(b.total) FILTER (WHERE %s), 0)      AS revenue
                        FROM generate_series(CAST(:from AS date), CAST(:to AS date), interval '1 day') AS d
                        LEFT JOIN bookings b
                               ON (b.created_at AT TIME ZONE 'Asia/Ho_Chi_Minh')::date = d::date %s
                        GROUP BY d ORDER BY d
                        """.formatted(PAID.replace("status", "b.status").replace("confirmed_at", "b.confirmed_at"),
                        propertyFilter(propertyIds).replace("property_id", "b.property_id")))
                .param("from", from).param("to", toInclusive);
        if (propertyIds != null) {
            sql = sql.param("ids", propertyIds);
        }
        return sql.query((rs, i) -> new DailyRevenue(rs.getObject("day", LocalDate.class), rs.getLong("bookings"),
                rs.getLong("revenue"))).list();
    }

    @Override
    public List<BookingSummary> arrivals(Collection<UUID> propertyIds, LocalDate from, LocalDate toInclusive, int limit) {
        if (propertyIds != null && propertyIds.isEmpty()) {
            return List.of();
        }
        Specification<Booking> spec = (root, query, cb) -> {
            List<Predicate> where = new ArrayList<>();
            where.add(cb.equal(root.get("status"), BookingStatus.CONFIRMED));
            where.add(cb.between(root.get("checkIn"), from, toInclusive));
            if (propertyIds != null) {
                where.add(root.get("propertyId").in(propertyIds));
            }
            return cb.and(where.toArray(Predicate[]::new));
        };
        return bookings.findAll(spec, PageRequest.of(0, limit, Sort.by("checkIn", "guestName"))).map(JpaBookingQueries::summary).getContent();
    }

    private static String propertyFilter(Collection<UUID> propertyIds) {
        return propertyIds == null ? "" : "AND property_id IN (:ids)";
    }

    private static BookingSummary summary(Booking b) {
        return new BookingSummary(b.getId(), b.getCode(), b.getStatus(), b.getPropertyId(), b.getPropertyName(),
                b.getRoomTypeName(), b.getCheckIn(), b.getCheckOut(), b.getRooms(), b.getGuests(), b.getGuestName(),
                b.getGuestPhone(), b.getTotal(), b.getRefundAmount(), b.getCreatedAt());
    }

    @Override
    public Page search(Collection<UUID> propertyIds, BookingStatus status, String text, int page, int size) {
        if (propertyIds != null && propertyIds.isEmpty()) {
            return new Page(List.of(), page, size, 0);
        }
        Specification<Booking> spec = (root, query, cb) -> {
            List<Predicate> where = new ArrayList<>();
            if (propertyIds != null) {
                where.add(root.get("propertyId").in(propertyIds));
            }
            if (status != null) {
                where.add(cb.equal(root.get("status"), status));
            }
            if (text != null && !text.isBlank()) {
                String like = "%" + text.trim().toLowerCase() + "%";
                where.add(cb.or(cb.like(cb.lower(root.get("code")), like), cb.like(cb.lower(root.get("guestName")), like)));
            }
            return cb.and(where.toArray(Predicate[]::new));
        };
        var result = bookings.findAll(spec, PageRequest.of(page, size, Sort.by(Sort.Direction.DESC, "createdAt")));
        return new Page(result.map(JpaBookingQueries::summary).getContent(), page, size, result.getTotalElements());
    }
}
