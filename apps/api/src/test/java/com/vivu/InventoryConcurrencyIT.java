package com.vivu;

import static org.assertj.core.api.Assertions.assertThat;

import com.vivu.inventory.InventoryApi;
import com.vivu.inventory.RoomUnavailableException;
import com.vivu.support.IntegrationTest;
import java.time.Instant;
import java.time.LocalDate;
import java.util.UUID;
import java.util.concurrent.CountDownLatch;
import java.util.concurrent.Executors;
import java.util.concurrent.atomic.AtomicInteger;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.transaction.support.TransactionTemplate;

/**
 * The core guarantee of the platform: 200 customers race for the last 5 rooms over a 3-night stay,
 * and exactly 5 succeed. No overselling, no deadlocks.
 */
@IntegrationTest
class InventoryConcurrencyIT {

    @Autowired InventoryApi inventory;
    @Autowired TransactionTemplate tx;
    @Autowired JdbcClient jdbc;

    @Test
    void neverOversellsUnderConcurrentLoad() throws Exception {
        UUID roomType = jdbc.sql("SELECT id FROM room_types WHERE name = 'Ocean Studio'").query(UUID.class).single();
        LocalDate checkIn = LocalDate.now().plusDays(60);
        LocalDate checkOut = checkIn.plusDays(3);
        inventory.updateRates(roomType, checkIn, checkOut.minusDays(1), null, 5, false);

        int customers = 200;
        AtomicInteger succeeded = new AtomicInteger();
        AtomicInteger soldOut = new AtomicInteger();
        CountDownLatch start = new CountDownLatch(1);
        try (var pool = Executors.newVirtualThreadPerTaskExecutor()) {
            for (int i = 0; i < customers; i++) {
                // Overlapping but different ranges to provoke lock-ordering problems.
                LocalDate in = i % 2 == 0 ? checkIn : checkIn.plusDays(1);
                LocalDate out = i % 2 == 0 ? checkOut : checkOut.minusDays(0);
                pool.submit(() -> {
                    start.await();
                    try {
                        tx.executeWithoutResult(s -> inventory.hold(roomType, in, out, 1,
                                Instant.now().plusSeconds(900), "LOAD-TEST"));
                        succeeded.incrementAndGet();
                    } catch (RoomUnavailableException e) {
                        soldOut.incrementAndGet();
                    }
                    return null;
                });
            }
            start.countDown();
        }

        assertThat(succeeded.get()).isEqualTo(5);
        assertThat(soldOut.get()).isEqualTo(customers - 5);
        inventory.calendar(roomType, checkIn, checkOut.minusDays(1)).forEach(night ->
                assertThat(night.heldRooms() + night.soldRooms()).isLessThanOrEqualTo(night.totalRooms()));
    }
}
