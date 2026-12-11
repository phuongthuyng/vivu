package com.vivu.payment;

import java.time.Instant;
import java.util.UUID;

public record PaymentSucceeded(UUID paymentId, UUID referenceId, long amount, PaymentMethod method, Instant paidAt) {
}
