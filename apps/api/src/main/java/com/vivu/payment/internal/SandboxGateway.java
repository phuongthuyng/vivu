package com.vivu.payment.internal;

import com.vivu.payment.PaymentMethod;
import java.util.Map;
import java.util.Optional;
import java.util.TreeMap;
import java.util.UUID;
import java.util.stream.Collectors;
import org.springframework.stereotype.Component;

/**
 * A simulated provider that behaves like a real one: hosted checkout page, HMAC-SHA256 signed callbacks
 * and provider transaction ids. Lets the full payment flow run end-to-end without a merchant account.
 */
@Component
class SandboxGateway implements PaymentGateway {

    static final String SIGNATURE = "signature";

    private final PaymentProperties props;

    SandboxGateway(PaymentProperties props) {
        this.props = props;
    }

    @Override
    public PaymentMethod method() {
        return PaymentMethod.SANDBOX;
    }

    @Override
    public String checkoutUrl(Payment payment, String clientIp) {
        return props.publicBaseUrl() + "/sandbox/checkout/" + payment.getId();
    }

    /** Builds the callback the "provider" sends after the customer pays or cancels. */
    Map<String, String> signedCallback(Payment payment, boolean success) {
        Map<String, String> params = new TreeMap<>();
        params.put("paymentId", payment.getId().toString());
        params.put("amount", Long.toString(payment.getAmount()));
        params.put("result", success ? "SUCCESS" : "CANCELLED");
        params.put("transactionId", "SBX" + Long.toString(System.nanoTime(), 36).toUpperCase());
        params.put(SIGNATURE, sign(params));
        return params;
    }

    @Override
    public Optional<Callback> verify(Map<String, String> params) {
        if (!Hmac.matches(sign(params), params.get(SIGNATURE))) {
            return Optional.empty();
        }
        boolean success = "SUCCESS".equals(params.get("result"));
        return Optional.of(new Callback(UUID.fromString(params.get("paymentId")), success,
                Long.parseLong(params.get("amount")), params.get("transactionId"),
                success ? null : "Khách huỷ thanh toán"));
    }

    @Override
    public boolean refundsSettleImmediately() {
        return true;
    }

    String sign(Map<String, String> params) {
        String canonical = new TreeMap<>(params).entrySet().stream()
                .filter(e -> !SIGNATURE.equals(e.getKey()))
                .map(e -> e.getKey() + "=" + e.getValue())
                .collect(Collectors.joining("&"));
        return Hmac.hex("HmacSHA256", props.sandbox().hashSecret(), canonical);
    }
}
