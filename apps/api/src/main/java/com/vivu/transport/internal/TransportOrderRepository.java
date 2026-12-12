package com.vivu.transport.internal;

import java.time.Instant;
import java.util.List;
import java.util.Optional;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;

interface TransportOrderRepository extends JpaRepository<TransportOrder, UUID> {

    Optional<TransportOrder> findByUserIdAndIdempotencyKey(UUID userId, String idempotencyKey);

    Optional<TransportOrder> findByCode(String code);

    List<TransportOrder> findTop50ByUserIdOrderByCreatedAtDesc(UUID userId);

    @Query(value = """
            SELECT id FROM transport_orders WHERE status = 'PENDING_PAYMENT' AND expires_at < :now
            ORDER BY expires_at LIMIT 100 FOR UPDATE SKIP LOCKED
            """, nativeQuery = true)
    List<UUID> lockOverdue(Instant now);
}
