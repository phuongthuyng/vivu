package com.vivu.booking.internal;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;

@Component
class BookingExpiryJob {

    private static final Logger log = LoggerFactory.getLogger(BookingExpiryJob.class);

    private final BookingService bookings;

    BookingExpiryJob(BookingService bookings) {
        this.bookings = bookings;
    }

    @Scheduled(fixedDelayString = "${vivu.booking.expiry-sweep-interval}", initialDelayString = "PT30S")
    void run() {
        int expired = bookings.expireOverdue();
        if (expired > 0) {
            log.info("Expired {} unpaid booking(s)", expired);
        }
    }
}
