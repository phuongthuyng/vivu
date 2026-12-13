package com.vivu.promotion;

import java.util.UUID;

public interface PromotionApi {

    /** Validates a code for an amount without using it. @throws com.vivu.shared.error.ApiException with a VOUCHER_* code */
    VoucherQuote quote(String code, UUID userId, String product, long amount);

    /**
     * Consumes one use of the code for {@code referenceId} inside the caller's transaction (MANDATORY), so the
     * redemption and the order commit or roll back together.
     */
    VoucherQuote redeem(String code, UUID userId, String product, long amount, UUID referenceId);

    /** Gives the use back when the order is cancelled or expires before payment. Idempotent. */
    void release(UUID referenceId);

    record VoucherQuote(String code, String title, long discount) {
    }
}
