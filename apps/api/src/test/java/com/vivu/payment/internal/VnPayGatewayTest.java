package com.vivu.payment.internal;

import static org.assertj.core.api.Assertions.assertThat;

import com.vivu.payment.PaymentMethod;
import java.net.URI;
import java.net.URLDecoder;
import java.nio.charset.StandardCharsets;
import java.time.Instant;
import java.util.Map;
import java.util.TreeMap;
import java.util.UUID;
import org.junit.jupiter.api.Test;

class VnPayGatewayTest {

    private static final String SECRET = "VNPAYTESTSECRET";
    private final VnPayGateway gateway = new VnPayGateway(new PaymentProperties("https://api.vivu.local",
            new PaymentProperties.Sandbox("x"),
            new PaymentProperties.VnPay(true, "VIVU0001", SECRET, "https://sandbox.vnpayment.vn/paymentv2/vpcpay.html")));

    private final Payment payment = new Payment(com.vivu.payment.ProductType.HOTEL, UUID.randomUUID(), "VV-8K2QH7", 1_862_000, PaymentMethod.VNPAY,
            "http://localhost:3000/done", Instant.now());

    @Test
    void checkoutUrlIsSignedAndUsesAmountTimes100() {
        Map<String, String> params = query(gateway.checkoutUrl(payment, "1.2.3.4"));
        assertThat(params).containsEntry("vnp_Amount", "186200000").containsEntry("vnp_TmnCode", "VIVU0001");
        assertThat(params.get("vnp_SecureHash")).hasSize(128); // HMAC-SHA512 hex
    }

    @Test
    void verifiesSuccessfulReturnAndRejectsTampering() {
        Map<String, String> callback = new TreeMap<>();
        callback.put("vnp_TxnRef", payment.getId().toString().replace("-", ""));
        callback.put("vnp_Amount", "186200000");
        callback.put("vnp_ResponseCode", "00");
        callback.put("vnp_TransactionStatus", "00");
        callback.put("vnp_TransactionNo", "14512345");
        callback.put("vnp_SecureHash", Hmac.hex("HmacSHA512", SECRET, VnPayGateway.encode(new TreeMap<>(callback))));

        assertThat(gateway.verify(callback)).hasValueSatisfying(c -> {
            assertThat(c.paymentId()).isEqualTo(payment.getId());
            assertThat(c.success()).isTrue();
            assertThat(c.amount()).isEqualTo(1_862_000);
        });

        callback.put("vnp_Amount", "100");
        assertThat(gateway.verify(callback)).isEmpty();
    }

    private static Map<String, String> query(String url) {
        Map<String, String> out = new TreeMap<>();
        for (String pair : URI.create(url).getRawQuery().split("&")) {
            String[] kv = pair.split("=", 2);
            out.put(kv[0], URLDecoder.decode(kv[1], StandardCharsets.US_ASCII));
        }
        return out;
    }
}
