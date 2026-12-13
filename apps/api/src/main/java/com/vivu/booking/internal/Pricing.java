package com.vivu.booking.internal;

/** Pure pricing rules, kept free of Spring so they are trivial to unit test. */
final class Pricing {

    private Pricing() {
    }

    record Price(long subtotal, long discount, long taxes, long total) {
    }

    /** VAT &amp; service charge, rounded half-up to whole đồng. */
    static Price of(long subtotal, int taxRatePercent) {
        return of(subtotal, 0, taxRatePercent);
    }

    /** A voucher discount lowers the taxable amount: taxes are charged on what the customer actually pays for. */
    static Price of(long subtotal, long discount, int taxRatePercent) {
        long taxable = Math.max(0, subtotal - discount);
        long taxes = Math.round(taxable * taxRatePercent / 100.0);
        return new Price(subtotal, discount, taxes, taxable + taxes);
    }

    /** Full refund before the free-cancellation deadline, 50% after it (policy shown on W17). */
    static long refundFor(long paidTotal, boolean beforeFreeCancellationDeadline) {
        return beforeFreeCancellationDeadline ? paidTotal : paidTotal / 2;
    }
}
