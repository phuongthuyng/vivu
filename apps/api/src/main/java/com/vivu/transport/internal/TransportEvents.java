package com.vivu.transport.internal;

import com.vivu.payment.PaymentSucceeded;
import com.vivu.payment.ProductType;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.modulith.events.ApplicationModuleListener;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;

@Component
class TransportEvents {

    private static final Logger log = LoggerFactory.getLogger(TransportEvents.class);

    private final TransportOrderService orders;

    TransportEvents(TransportOrderService orders) {
        this.orders = orders;
    }

    @ApplicationModuleListener
    void on(PaymentSucceeded event) {
        if (event.product() == ProductType.BUS || event.product() == ProductType.TRAIN) {
            orders.onPaymentSucceeded(event.referenceId(), event.amount());
        }
    }

    @Scheduled(fixedDelayString = "${vivu.booking.expiry-sweep-interval}", initialDelayString = "PT40S")
    void expireOverdue() {
        int n = orders.expireOverdue();
        if (n > 0) {
            log.info("Expired {} unpaid ticket order(s)", n);
        }
    }
}
