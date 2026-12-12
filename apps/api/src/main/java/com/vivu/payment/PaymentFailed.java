package com.vivu.payment;

import java.util.UUID;

public record PaymentFailed(UUID paymentId, ProductType product, UUID referenceId, String reason) {
}
