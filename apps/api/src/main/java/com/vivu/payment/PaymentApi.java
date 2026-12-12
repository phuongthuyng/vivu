package com.vivu.payment;

import java.util.UUID;

/** Public API of the payment module. Payments are attached to an opaque business reference. */
public interface PaymentApi {

    /** Creates a payment and returns where to send the customer to pay. */
    PaymentSession initiate(PaymentRequest request);

    /** Refunds {@code amount} of the successful payment for this reference (no-op if amount is 0). */
    void refund(UUID referenceId, long amount, String reason);

    record PaymentRequest(ProductType product, UUID referenceId, String referenceCode, long amount,
                          PaymentMethod method, String returnUrl, String clientIp) {
    }

    record PaymentSession(UUID paymentId, PaymentMethod method, String redirectUrl) {
    }
}
