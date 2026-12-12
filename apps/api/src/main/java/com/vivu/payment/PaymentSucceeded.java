package com.vivu.payment;

import java.time.Instant;
import java.util.UUID;

public record PaymentSucceeded(UUID paymentId, ProductType product, UUID referenceId, long amount, PaymentMethod method, Instant paidAt) {
}
