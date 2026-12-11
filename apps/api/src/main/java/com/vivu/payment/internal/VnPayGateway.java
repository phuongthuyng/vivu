package com.vivu.payment.internal;

import com.vivu.payment.PaymentMethod;
import java.net.URLEncoder;
import java.nio.charset.StandardCharsets;
import java.time.ZoneId;
import java.time.ZonedDateTime;
import java.time.format.DateTimeFormatter;
import java.util.Map;
import java.util.Optional;
import java.util.TreeMap;
import java.util.UUID;
import java.util.stream.Collectors;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.stereotype.Component;

/**
 * VNPay adapter (API v2.1.0). Active only when {@code vivu.payment.vnpay.enabled=true} and sandbox
 * credentials from sandbox.vnpayment.vn are configured.
 */
@Component
@ConditionalOnProperty(prefix = "vivu.payment.vnpay", name = "enabled", havingValue = "true")
class VnPayGateway implements PaymentGateway {

    private static final DateTimeFormatter TS = DateTimeFormatter.ofPattern("yyyyMMddHHmmss");
    private static final ZoneId VN = ZoneId.of("Asia/Ho_Chi_Minh");

    private final PaymentProperties props;

    VnPayGateway(PaymentProperties props) {
        this.props = props;
    }

    @Override
    public PaymentMethod method() {
        return PaymentMethod.VNPAY;
    }

    @Override
    public String checkoutUrl(Payment payment, String clientIp) {
        ZonedDateTime now = ZonedDateTime.now(VN);
        Map<String, String> params = new TreeMap<>();
        params.put("vnp_Version", "2.1.0");
        params.put("vnp_Command", "pay");
        params.put("vnp_TmnCode", props.vnpay().tmnCode());
        params.put("vnp_Amount", Long.toString(payment.getAmount() * 100)); // VNPay expects amount x 100
        params.put("vnp_CurrCode", "VND");
        params.put("vnp_TxnRef", payment.getId().toString().replace("-", ""));
        params.put("vnp_OrderInfo", "Thanh toan don " + payment.getReferenceCode());
        params.put("vnp_OrderType", "other");
        params.put("vnp_Locale", "vn");
        params.put("vnp_ReturnUrl", props.publicBaseUrl() + "/api/v1/payments/webhooks/vnpay-return");
        params.put("vnp_IpAddr", clientIp == null ? "127.0.0.1" : clientIp);
        params.put("vnp_CreateDate", TS.format(now));
        params.put("vnp_ExpireDate", TS.format(now.plusMinutes(15)));
        String query = encode(params);
        return props.vnpay().payUrl() + "?" + query + "&vnp_SecureHash=" + sign(query);
    }

    @Override
    public Optional<Callback> verify(Map<String, String> raw) {
        Map<String, String> params = new TreeMap<>(raw);
        String received = params.remove("vnp_SecureHash");
        params.remove("vnp_SecureHashType");
        params.entrySet().removeIf(e -> !e.getKey().startsWith("vnp_") || e.getValue() == null || e.getValue().isEmpty());
        if (!Hmac.matches(sign(encode(params)), received)) {
            return Optional.empty();
        }
        String ref = params.get("vnp_TxnRef");
        UUID paymentId = UUID.fromString(ref.replaceFirst("(\\w{8})(\\w{4})(\\w{4})(\\w{4})(\\w{12})", "$1-$2-$3-$4-$5"));
        boolean success = "00".equals(params.get("vnp_ResponseCode")) && "00".equals(params.get("vnp_TransactionStatus"));
        return Optional.of(new Callback(paymentId, success, Long.parseLong(params.get("vnp_Amount")) / 100,
                params.get("vnp_TransactionNo"), success ? null : "VNPay response " + params.get("vnp_ResponseCode")));
    }

    @Override
    public boolean refundsSettleImmediately() {
        return false; // VNPay refunds go through its refund API / merchant portal asynchronously.
    }

    private String sign(String data) {
        return Hmac.hex("HmacSHA512", props.vnpay().hashSecret(), data);
    }

    /** VNPay signs the URL-encoded (US-ASCII, '+' for spaces) query string with keys sorted. */
    static String encode(Map<String, String> sorted) {
        return sorted.entrySet().stream()
                .map(e -> URLEncoder.encode(e.getKey(), StandardCharsets.US_ASCII) + "="
                        + URLEncoder.encode(e.getValue(), StandardCharsets.US_ASCII))
                .collect(Collectors.joining("&"));
    }
}
