package com.vivu.payment.internal;

import com.vivu.payment.PaymentMethod;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import java.net.URI;
import java.util.Map;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.util.UriComponentsBuilder;

@RestController
@Tag(name = "Payment webhooks")
class PaymentWebhookController {

    private final PaymentService payments;

    PaymentWebhookController(PaymentService payments) {
        this.payments = payments;
    }

    @PostMapping("/api/v1/payments/webhooks/sandbox")
    @Operation(summary = "Signed notification from the simulated gateway")
    ResponseEntity<Map<String, String>> sandbox(@RequestParam Map<String, String> params) {
        var outcome = payments.handleCallback(PaymentMethod.SANDBOX, params);
        HttpStatus status = outcome == PaymentService.CallbackOutcome.INVALID_SIGNATURE ? HttpStatus.UNAUTHORIZED : HttpStatus.OK;
        return ResponseEntity.status(status).body(Map.of("outcome", outcome.name()));
    }

    /** VNPay IPN: always HTTP 200 with a VNPay response code, as required by their spec. */
    @GetMapping("/api/v1/payments/webhooks/vnpay")
    @Operation(summary = "VNPay IPN (server-to-server)")
    Map<String, String> vnpayIpn(@RequestParam Map<String, String> params) {
        return switch (payments.handleCallback(PaymentMethod.VNPAY, params)) {
            case PROCESSED -> Map.of("RspCode", "00", "Message", "Confirm Success");
            case ALREADY_PROCESSED -> Map.of("RspCode", "02", "Message", "Order already confirmed");
            case INVALID_SIGNATURE -> Map.of("RspCode", "97", "Message", "Invalid signature");
            case UNKNOWN_PAYMENT -> Map.of("RspCode", "01", "Message", "Order not found");
            case AMOUNT_MISMATCH -> Map.of("RspCode", "04", "Message", "Invalid amount");
        };
    }

    /**
     * Browser return from VNPay. IPN cannot reach a laptop, so the (signed) return is processed too;
     * handling is idempotent, so whichever arrives first wins.
     */
    @GetMapping("/api/v1/payments/webhooks/vnpay-return")
    ResponseEntity<Void> vnpayReturn(@RequestParam Map<String, String> params) {
        var outcome = payments.handleCallback(PaymentMethod.VNPAY, params);
        String txnRef = params.getOrDefault("vnp_TxnRef", "");
        String paymentId = txnRef.replaceFirst("(\\w{8})(\\w{4})(\\w{4})(\\w{4})(\\w{12})", "$1-$2-$3-$4-$5");
        Payment p = payments.get(java.util.UUID.fromString(paymentId));
        boolean ok = outcome != PaymentService.CallbackOutcome.INVALID_SIGNATURE && "00".equals(params.get("vnp_ResponseCode"));
        URI back = UriComponentsBuilder.fromUriString(p.getReturnUrl())
                .queryParam("paymentId", paymentId).queryParam("status", ok ? "success" : "failed").build().toUri();
        return ResponseEntity.status(HttpStatus.SEE_OTHER).location(back).build();
    }
}
