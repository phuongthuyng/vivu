package com.vivu.booking.internal;

/** Pure pricing rules, kept free of Spring so they are trivial to unit test. */
final class Pricing {

    private Pricing() {
    }

    record Price(long subtotal, long taxes, long total) {
    }

    /** VAT &amp; service charge, rounded half-up to whole đồng. */
    static Price of(long subtotal, int taxRatePercent) {
        long taxes = Math.round(subtotal * taxRatePercent / 100.0);
        return new Price(subtotal, taxes, subtotal + taxes);
    }

    /** Full refund before the free-cancellation deadline, 50% after it (policy shown on W17). */
    static long refundFor(long paidTotal, boolean beforeFreeCancellationDeadline) {
        return beforeFreeCancellationDeadline ? paidTotal : paidTotal / 2;
    }
}
