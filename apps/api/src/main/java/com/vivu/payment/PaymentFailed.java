package com.vivu.payment;

import java.util.UUID;

public record PaymentFailed(UUID paymentId, UUID referenceId, String reason) {
}
