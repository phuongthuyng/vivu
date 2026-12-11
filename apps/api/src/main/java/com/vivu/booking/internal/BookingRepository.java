package com.vivu.booking.internal;

import java.time.Instant;
import java.util.List;
import java.util.Optional;
import java.util.UUID;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;
import org.springframework.data.jpa.repository.Query;

interface BookingRepository extends JpaRepository<Booking, UUID>, JpaSpecificationExecutor<Booking> {

    Optional<Booking> findByUserIdAndIdempotencyKey(UUID userId, String idempotencyKey);

    Optional<Booking> findByCode(String code);

    Page<Booking> findByUserIdOrderByCreatedAtDesc(UUID userId, Pageable pageable);

    /** Claims a batch of overdue bookings; SKIP LOCKED lets several API instances sweep in parallel. */
    @Query(value = """
            SELECT id FROM bookings
            WHERE status = 'PENDING_PAYMENT' AND expires_at < :now
            ORDER BY expires_at LIMIT 100
            FOR UPDATE SKIP LOCKED
            """, nativeQuery = true)
    List<UUID> lockOverdue(Instant now);
}
