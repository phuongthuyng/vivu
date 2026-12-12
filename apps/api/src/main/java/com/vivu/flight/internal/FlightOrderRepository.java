package com.vivu.flight.internal;

import java.time.Instant;
import java.util.List;
import java.util.Optional;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;

interface FlightOrderRepository extends JpaRepository<FlightOrder, UUID> {

    Optional<FlightOrder> findByUserIdAndIdempotencyKey(UUID userId, String idempotencyKey);

    Optional<FlightOrder> findByCode(String code);

    List<FlightOrder> findTop50ByUserIdOrderByCreatedAtDesc(UUID userId);

    @Query(value = """
            SELECT id FROM flight_orders WHERE status = 'PENDING_PAYMENT' AND expires_at < :now
            ORDER BY expires_at LIMIT 100 FOR UPDATE SKIP LOCKED
            """, nativeQuery = true)
    List<UUID> lockOverdue(Instant now);
}
