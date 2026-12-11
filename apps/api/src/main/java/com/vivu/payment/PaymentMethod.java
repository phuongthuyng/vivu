package com.vivu.payment;

public enum PaymentMethod {
    /** Built-in simulated gateway with a hosted checkout page and signed callbacks. */
    SANDBOX,
    /** VNPay (sandbox or production credentials). */
    VNPAY
}
