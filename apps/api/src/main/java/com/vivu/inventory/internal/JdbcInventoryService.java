package com.vivu.inventory.internal;

import com.vivu.inventory.InventoryApi;
import com.vivu.inventory.RoomUnavailableException;
import com.vivu.shared.error.ApiException;
import java.sql.Timestamp;
import java.time.Clock;
import java.time.Instant;
import java.time.LocalDate;
import java.time.temporal.ChronoUnit;
import java.util.Collection;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Propagation;
import org.springframework.transaction.annotation.Transactional;

/**
 * Plain SQL on purpose: the correctness of inventory depends on exact locking behaviour, which is easier
 * to reason about (and review) as SQL than through an ORM. See docs/adr/0002-inventory-holds.md.
 */
@Service
class JdbcInventoryService implements InventoryApi {

    private static final Logger log = LoggerFactory.getLogger(JdbcInventoryService.class);

    private final JdbcClient jdbc;
    private final Clock clock;

    JdbcInventoryService(JdbcClient jdbc, Clock clock) {
        this.jdbc = jdbc;
        this.clock = clock;
    }

    @Override
    @Transactional(readOnly = true)
    public Map<UUID, Quote> quote(Collection<UUID> roomTypeIds, LocalDate checkIn, LocalDate checkOut, int rooms) {
        Map<UUID, Quote> result = new HashMap<>();
        if (roomTypeIds.isEmpty()) {
            return result;
        }
        int nights = (int) ChronoUnit.DAYS.between(checkIn, checkOut);
        jdbc.sql("""
                        SELECT room_type_id,
                               count(*)                                     AS nights,
                               min(total_rooms - held_rooms - sold_rooms)  AS min_available,
                               bool_or(closed)                              AS any_closed,
                               sum(price)                                   AS price_sum
                        FROM room_inventory
                        WHERE room_type_id IN (:ids) AND stay_date >= :checkIn AND stay_date < :checkOut
                        GROUP BY room_type_id
                        """)
                .param("ids", roomTypeIds)
                .param("checkIn", checkIn)
                .param("checkOut", checkOut)
                .query((rs, i) -> {
                    UUID id = rs.getObject("room_type_id", UUID.class);
                    int minAvailable = rs.getInt("min_available");
                    boolean complete = rs.getInt("nights") == nights;
                    boolean available = complete && !rs.getBoolean("any_closed") && minAvailable >= rooms;
                    long priceSum = rs.getLong("price_sum");
                    return new Quote(id, available, complete ? Math.max(0, minAvailable) : 0,
                            priceSum * rooms, Math.round((double) priceSum / Math.max(1, nights)));
                })
                .list()
                .forEach(q -> result.put(q.roomTypeId(), q));
        return result;
    }

    @Override
    @Transactional(propagation = Propagation.MANDATORY)
    public Hold hold(UUID roomTypeId, LocalDate checkIn, LocalDate checkOut, int rooms, Instant expiresAt, String reference) {
        int nights = (int) ChronoUnit.DAYS.between(checkIn, checkOut);

        // 1) Lock the affected nights in a deterministic order so concurrent holds on overlapping
        //    ranges queue up instead of deadlocking.
        jdbc.sql("""
                        SELECT stay_date FROM room_inventory
                        WHERE room_type_id = :rt AND stay_date >= :checkIn AND stay_date < :checkOut
                        ORDER BY stay_date
                        FOR UPDATE
                        """)
                .param("rt", roomTypeId).param("checkIn", checkIn).param("checkOut", checkOut)
                .query(LocalDate.class).list();

        // 2) Conditional decrement: only succeeds for nights that still have enough rooms.
        int updated = jdbc.sql("""
                        UPDATE room_inventory SET held_rooms = held_rooms + :rooms
                        WHERE room_type_id = :rt AND stay_date >= :checkIn AND stay_date < :checkOut
                          AND NOT closed AND total_rooms - held_rooms - sold_rooms >= :rooms
                        """)
                .param("rooms", rooms).param("rt", roomTypeId).param("checkIn", checkIn).param("checkOut", checkOut)
                .update();

        // 3) All-or-nothing: if any night failed, throwing rolls back the nights we did update.
        if (updated != nights) {
            throw new RoomUnavailableException();
        }

        long priceSum = jdbc.sql("""
                        SELECT coalesce(sum(price), 0) FROM room_inventory
                        WHERE room_type_id = :rt AND stay_date >= :checkIn AND stay_date < :checkOut
                        """)
                .param("rt", roomTypeId).param("checkIn", checkIn).param("checkOut", checkOut)
                .query(Long.class).single();

        UUID holdId = UUID.randomUUID();
        jdbc.sql("""
                        INSERT INTO inventory_holds (id, room_type_id, check_in, check_out, rooms, status, reference, expires_at, created_at)
                        VALUES (:id, :rt, :checkIn, :checkOut, :rooms, 'HELD', :reference, :expiresAt, :now)
                        """)
                .param("id", holdId).param("rt", roomTypeId).param("checkIn", checkIn).param("checkOut", checkOut)
                .param("rooms", rooms).param("reference", reference)
                .param("expiresAt", Timestamp.from(expiresAt)).param("now", Timestamp.from(clock.instant()))
                .update();
        log.debug("Held {} room(s) of {} for {} night(s), hold {}", rooms, roomTypeId, nights, holdId);
        return new Hold(holdId, priceSum * rooms);
    }

    @Override
    @Transactional
    public boolean confirm(UUID holdId) {
        HoldRow hold = transition(holdId, "HELD", "CONFIRMED");
        if (hold == null) {
            return false;
        }
        adjust(hold, "held_rooms = held_rooms - :rooms, sold_rooms = sold_rooms + :rooms");
        return true;
    }

    @Override
    @Transactional
    public void release(UUID holdId) {
        HoldRow held = transition(holdId, "HELD", "RELEASED");
        if (held != null) {
            adjust(held, "held_rooms = held_rooms - :rooms");
            return;
        }
        HoldRow sold = transition(holdId, "CONFIRMED", "RELEASED");
        if (sold != null) {
            adjust(sold, "sold_rooms = sold_rooms - :rooms");
        }
    }

    @Override
    @Transactional(readOnly = true)
    public List<NightlyRate> calendar(UUID roomTypeId, LocalDate from, LocalDate toInclusive) {
        return jdbc.sql("""
                        SELECT stay_date, price, total_rooms, held_rooms, sold_rooms, closed FROM room_inventory
                        WHERE room_type_id = :rt AND stay_date BETWEEN :from AND :to ORDER BY stay_date
                        """)
                .param("rt", roomTypeId).param("from", from).param("to", toInclusive)
                .query((rs, i) -> new NightlyRate(rs.getObject("stay_date", LocalDate.class), rs.getLong("price"),
                        rs.getInt("total_rooms"), rs.getInt("held_rooms"), rs.getInt("sold_rooms"), rs.getBoolean("closed")))
                .list();
    }

    @Override
    @Transactional
    public void updateRates(UUID roomTypeId, LocalDate from, LocalDate toInclusive, Long price, Integer totalRooms, Boolean closed) {
        try {
            jdbc.sql("""
                            UPDATE room_inventory
                            SET price = coalesce(:price, price),
                                total_rooms = coalesce(:total, total_rooms),
                                closed = coalesce(:closed, closed)
                            WHERE room_type_id = :rt AND stay_date BETWEEN :from AND :to
                            """)
                    .param("price", price, java.sql.Types.BIGINT)
                    .param("total", totalRooms, java.sql.Types.INTEGER)
                    .param("closed", closed, java.sql.Types.BOOLEAN)
                    .param("rt", roomTypeId).param("from", from).param("to", toInclusive)
                    .update();
            // Nights that do not exist yet can only be opened when both price and allotment are known.
            if (price != null && totalRooms != null) {
                jdbc.sql("""
                                INSERT INTO room_inventory (room_type_id, stay_date, total_rooms, price, closed)
                                SELECT :rt, d::date, :total, :price, coalesce(:closed, false)
                                FROM generate_series(CAST(:from AS date), CAST(:to AS date), interval '1 day') AS d
                                ON CONFLICT (room_type_id, stay_date) DO NOTHING
                                """)
                        .param("rt", roomTypeId).param("total", totalRooms).param("price", price)
                        .param("closed", closed, java.sql.Types.BOOLEAN).param("from", from).param("to", toInclusive)
                        .update();
            }
        } catch (DataIntegrityViolationException e) {
            throw ApiException.conflict("ALLOTMENT_BELOW_SOLD",
                    "Không thể giảm số phòng thấp hơn số phòng đã bán hoặc đang giữ");
        }
    }

    @Override
    @Transactional(readOnly = true)
    public Occupancy occupancy(Collection<UUID> roomTypeIds, LocalDate from, LocalDate toExclusive) {
        if (roomTypeIds.isEmpty()) {
            return new Occupancy(0, 0);
        }
        return jdbc.sql("""
                        SELECT coalesce(sum(sold_rooms), 0) AS sold, coalesce(sum(total_rooms) FILTER (WHERE NOT closed), 0) AS offered
                        FROM room_inventory
                        WHERE room_type_id IN (:ids) AND stay_date >= :from AND stay_date < :to
                        """)
                .param("ids", roomTypeIds).param("from", from).param("to", toExclusive)
                .query((rs, i) -> new Occupancy(rs.getLong("sold"), rs.getLong("offered"))).single();
    }

    /** Releases holds whose booking never came back (safety net; bookings normally release their own holds). */
    @Transactional
    public int releaseAbandonedHolds(Instant olderThan) {
        List<UUID> ids = jdbc.sql("""
                        SELECT id FROM inventory_holds WHERE status = 'HELD' AND expires_at < :cutoff
                        ORDER BY expires_at LIMIT 200 FOR UPDATE SKIP LOCKED
                        """)
                .param("cutoff", Timestamp.from(olderThan))
                .query(UUID.class).list();
        ids.forEach(this::release);
        return ids.size();
    }

    private HoldRow transition(UUID holdId, String from, String to) {
        return jdbc.sql("""
                        UPDATE inventory_holds SET status = :to WHERE id = :id AND status = :from
                        RETURNING room_type_id, check_in, check_out, rooms
                        """)
                .param("to", to).param("id", holdId).param("from", from)
                .query((rs, i) -> new HoldRow(rs.getObject("room_type_id", UUID.class),
                        rs.getObject("check_in", LocalDate.class), rs.getObject("check_out", LocalDate.class), rs.getInt("rooms")))
                .optional().orElse(null);
    }

    private void adjust(HoldRow hold, String setClause) {
        jdbc.sql("UPDATE room_inventory SET " + setClause
                        + " WHERE room_type_id = :rt AND stay_date >= :checkIn AND stay_date < :checkOut")
                .param("rooms", hold.rooms()).param("rt", hold.roomTypeId())
                .param("checkIn", hold.checkIn()).param("checkOut", hold.checkOut())
                .update();
    }

    private record HoldRow(UUID roomTypeId, LocalDate checkIn, LocalDate checkOut, int rooms) {
    }
}
