package com.vivu.payment.internal;

import org.springframework.boot.context.properties.ConfigurationProperties;

@ConfigurationProperties(prefix = "vivu.payment")
record PaymentProperties(String publicBaseUrl, Sandbox sandbox, VnPay vnpay) {

    record Sandbox(String hashSecret) {
    }

    record VnPay(boolean enabled, String tmnCode, String hashSecret, String payUrl) {
    }
}
