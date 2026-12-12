package com.vivu.payment.internal;

import static org.assertj.core.api.Assertions.assertThat;

import com.vivu.payment.PaymentMethod;
import java.time.Instant;
import java.util.HashMap;
import java.util.UUID;
import org.junit.jupiter.api.Test;

class SandboxGatewayTest {

    private final SandboxGateway gateway = new SandboxGateway(new PaymentProperties("http://localhost:8080",
            new PaymentProperties.Sandbox("test-secret"), new PaymentProperties.VnPay(false, null, null, null)));

    private final Payment payment = new Payment(com.vivu.payment.ProductType.HOTEL, UUID.randomUUID(), "VV-TEST01", 1_500_000, PaymentMethod.SANDBOX,
            "http://localhost:3000/done", Instant.now());

    @Test
    void acceptsCallbackWithValidSignature() {
        var callback = gateway.verify(gateway.signedCallback(payment, true));
        assertThat(callback).hasValueSatisfying(c -> {
            assertThat(c.paymentId()).isEqualTo(payment.getId());
            assertThat(c.success()).isTrue();
            assertThat(c.amount()).isEqualTo(1_500_000);
        });
    }

    @Test
    void rejectsTamperedAmount() {
        var params = new HashMap<>(gateway.signedCallback(payment, true));
        params.put("amount", "1000");
        assertThat(gateway.verify(params)).isEmpty();
    }

    @Test
    void rejectsMissingSignature() {
        var params = new HashMap<>(gateway.signedCallback(payment, true));
        params.remove(SandboxGateway.SIGNATURE);
        assertThat(gateway.verify(params)).isEmpty();
    }
}
