package com.vivu.flight.internal;

import com.vivu.payment.PaymentSucceeded;
import com.vivu.payment.ProductType;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.modulith.events.ApplicationModuleListener;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;

@Component
class FlightEvents {

    private static final Logger log = LoggerFactory.getLogger(FlightEvents.class);

    private final FlightService flights;

    FlightEvents(FlightService flights) {
        this.flights = flights;
    }

    @ApplicationModuleListener
    void on(PaymentSucceeded event) {
        if (event.product() == ProductType.FLIGHT) {
            flights.onPaymentSucceeded(event.referenceId(), event.amount());
        }
    }

    @Scheduled(fixedDelayString = "${vivu.booking.expiry-sweep-interval}", initialDelayString = "PT50S")
    void expireOverdue() {
        int n = flights.expireOverdue();
        if (n > 0) {
            log.info("Expired {} unpaid flight order(s)", n);
        }
    }
}
