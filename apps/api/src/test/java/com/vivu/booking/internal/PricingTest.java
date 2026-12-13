package com.vivu.booking.internal;

import static org.assertj.core.api.Assertions.assertThat;

import org.junit.jupiter.api.Test;

class PricingTest {

    @Test
    void addsTaxRoundedToWholeDong() {
        var price = Pricing.of(1_862_005, 10);
        assertThat(price.taxes()).isEqualTo(186_201);
        assertThat(price.total()).isEqualTo(2_048_206);
    }

    @Test
    void voucherDiscountIsAppliedBeforeTax() {
        var price = Pricing.of(2_000_000, 500_000, 10);
        assertThat(price.discount()).isEqualTo(500_000);
        assertThat(price.taxes()).isEqualTo(150_000);
        assertThat(price.total()).isEqualTo(1_650_000);
    }

    @Test
    void refundsEverythingBeforeTheFreeCancellationDeadline() {
        assertThat(Pricing.refundFor(2_000_000, true)).isEqualTo(2_000_000);
    }

    @Test
    void refundsHalfAfterTheDeadline() {
        assertThat(Pricing.refundFor(2_000_001, false)).isEqualTo(1_000_000);
    }
}
