package com.vivu.payment.internal;

import com.vivu.payment.PaymentMethod;
import java.util.Map;
import java.util.Optional;
import java.util.UUID;

/** Port to an external payment provider (hexagonal "adapter" per provider). */
interface PaymentGateway {

    PaymentMethod method();

    /** URL of the provider's hosted checkout page for this payment. */
    String checkoutUrl(Payment payment, String clientIp);

    /** Verifies the signature of a provider callback; empty if the signature is invalid. */
    Optional<Callback> verify(Map<String, String> params);

    /** Whether refunds settle immediately (true) or are completed asynchronously by the provider. */
    boolean refundsSettleImmediately();

    record Callback(UUID paymentId, boolean success, long amount, String providerTxnId, String failureReason) {
    }
}
