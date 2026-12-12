package com.vivu.transport.internal;

import com.vivu.shared.time.StayDates;
import com.vivu.transport.TransportKind;
import java.math.BigDecimal;
import java.sql.Timestamp;
import java.time.Clock;
import java.time.Instant;
import java.time.LocalDate;
import java.util.List;
import java.util.Optional;
import java.util.UUID;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.stereotype.Component;

/** Read side for search and seat maps (plain SQL projections, no entities). */
@Component
class TransportQueries {

    private static final String FREE = "(s.status = 'AVAILABLE' OR (s.status = 'HELD' AND s.held_until < :now))";

    private final JdbcClient jdbc;
    private final Clock clock;

    TransportQueries(JdbcClient jdbc, Clock clock) {
        this.jdbc = jdbc;
        this.clock = clock;
    }

    record Route(TransportKind kind, String fromSlug, String fromCity, String toSlug, String toCity) {
    }

    record TripSummary(UUID id, TransportKind kind, String code, String operator, BigDecimal rating, int reviewCount,
                       String vehicle, String originCity, String originStation, String destinationCity,
                       String destinationStation, Instant departsAt, Instant arrivesAt, int durationMinutes,
                       int seatsLeft, long priceFrom) {
    }

    record Seat(String seatNo, String section, String seatClass, int position, long price, boolean available) {
    }

    record TripDetail(TripSummary trip, List<Seat> seats) {
    }

    List<Route> routes() {
        return jdbc.sql("""
                        SELECT DISTINCT kind, origin_slug, origin_city, destination_slug, destination_city
                        FROM transport_trips ORDER BY kind, origin_city, destination_city
                        """)
                .query((rs, i) -> new Route(TransportKind.valueOf(rs.getString(1)), rs.getString(2), rs.getString(3),
                        rs.getString(4), rs.getString(5)))
                .list();
    }

    List<TripSummary> search(TransportKind kind, String from, String to, LocalDate date) {
        Instant start = date.atStartOfDay(StayDates.VIETNAM).toInstant();
        Instant end = date.plusDays(1).atStartOfDay(StayDates.VIETNAM).toInstant();
        Instant now = clock.instant();
        return jdbc.sql(summarySql("""
                        t.kind = :kind AND t.origin_slug = :from AND t.destination_slug = :to
                          AND t.departs_at >= :start AND t.departs_at < :end AND t.departs_at > :cutoff
                        """) + " ORDER BY t.departs_at")
                .param("kind", kind.name()).param("from", from).param("to", to)
                .param("start", Timestamp.from(start)).param("end", Timestamp.from(end))
                .param("cutoff", Timestamp.from(now.plusSeconds(30 * 60))).param("now", Timestamp.from(now))
                .query((rs, i) -> summary(rs)).list();
    }

    Optional<TripDetail> trip(UUID id) {
        Instant now = clock.instant();
        return jdbc.sql(summarySql("t.id = :id")).param("id", id).param("now", Timestamp.from(now))
                .query((rs, i) -> summary(rs)).optional()
                .map(trip -> new TripDetail(trip, jdbc.sql("SELECT s.*, " + FREE + " AS free FROM transport_seats s WHERE s.trip_id = :id ORDER BY s.position")
                        .param("id", id).param("now", Timestamp.from(now))
                        .query((rs, i) -> new Seat(rs.getString("seat_no"), rs.getString("section"), rs.getString("seat_class"),
                                rs.getInt("position"), rs.getLong("price"), rs.getBoolean("free")))
                        .list()));
    }

    private static String summarySql(String where) {
        return """
                SELECT t.*, o.name AS operator, o.rating, o.review_count,
                       (SELECT count(*) FROM transport_seats s WHERE s.trip_id = t.id AND %s) AS seats_left,
                       (SELECT min(price) FROM transport_seats s WHERE s.trip_id = t.id AND %s) AS price_from
                FROM transport_trips t JOIN transport_operators o ON o.id = t.operator_id
                WHERE %s
                """.formatted(FREE, FREE, where);
    }

    private static TripSummary summary(java.sql.ResultSet rs) throws java.sql.SQLException {
        Instant dep = rs.getTimestamp("departs_at").toInstant();
        Instant arr = rs.getTimestamp("arrives_at").toInstant();
        return new TripSummary(rs.getObject("id", UUID.class), TransportKind.valueOf(rs.getString("kind")), rs.getString("code"),
                rs.getString("operator"), rs.getBigDecimal("rating"), rs.getInt("review_count"), rs.getString("vehicle"),
                rs.getString("origin_city"), rs.getString("origin_station"), rs.getString("destination_city"),
                rs.getString("destination_station"), dep, arr, (int) java.time.Duration.between(dep, arr).toMinutes(),
                rs.getInt("seats_left"), rs.getLong("price_from"));
    }
}
