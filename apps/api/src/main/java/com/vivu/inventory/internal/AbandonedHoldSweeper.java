package com.vivu.inventory.internal;

import java.time.Clock;
import java.time.Duration;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;

@Component
class AbandonedHoldSweeper {

    private static final Logger log = LoggerFactory.getLogger(AbandonedHoldSweeper.class);
    /** Generous grace period: the booking module expires its own holds first. */
    private static final Duration GRACE = Duration.ofMinutes(30);

    private final JdbcInventoryService inventory;
    private final Clock clock;

    AbandonedHoldSweeper(JdbcInventoryService inventory, Clock clock) {
        this.inventory = inventory;
        this.clock = clock;
    }

    @Scheduled(fixedDelayString = "PT5M", initialDelayString = "PT1M")
    void sweep() {
        int released = inventory.releaseAbandonedHolds(clock.instant().minus(GRACE));
        if (released > 0) {
            log.warn("Released {} abandoned inventory hold(s)", released);
        }
    }
}
