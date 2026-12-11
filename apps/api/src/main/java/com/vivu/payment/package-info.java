/**
 * Payments: payment sessions, provider adapters (simulated sandbox gateway and VNPay),
 * signed webhook handling and refunds. Publishes {@link com.vivu.payment.PaymentSucceeded} /
 * {@link com.vivu.payment.PaymentFailed}; knows nothing about bookings.
 */
@ApplicationModule(displayName = "Payment")
package com.vivu.payment;

import org.springframework.modulith.ApplicationModule;
