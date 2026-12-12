package com.vivu.booking.internal;

import com.vivu.payment.PaymentFailed;
import com.vivu.payment.PaymentSucceeded;
import com.vivu.payment.ProductType;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.modulith.events.ApplicationModuleListener;
import org.springframework.stereotype.Component;

/**
 * {@code @ApplicationModuleListener} = async, after the payment transaction commits, in its own transaction.
 * The event publication registry (outbox) re-delivers it if processing fails or the app crashes.
 */
@Component
class PaymentEventListener {

    private static final Logger log = LoggerFactory.getLogger(PaymentEventListener.class);

    private final BookingService bookings;

    PaymentEventListener(BookingService bookings) {
        this.bookings = bookings;
    }

    @ApplicationModuleListener
    void on(PaymentSucceeded event) {
        if (event.product() != ProductType.HOTEL) {
            return;
        }
        bookings.onPaymentSucceeded(event.referenceId(), event.amount());
    }

    @ApplicationModuleListener
    void on(PaymentFailed event) {
        if (event.product() != ProductType.HOTEL) {
            return;
        }
        // The booking stays PENDING_PAYMENT so the customer can retry until the hold expires.
        log.info("Payment {} failed for booking {}: {}", event.paymentId(), event.referenceId(), event.reason());
    }
}
