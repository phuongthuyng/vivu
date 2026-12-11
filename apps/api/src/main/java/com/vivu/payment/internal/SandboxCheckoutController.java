package com.vivu.payment.internal;

import com.vivu.payment.PaymentMethod;
import io.swagger.v3.oas.annotations.Hidden;
import java.net.URI;
import java.text.NumberFormat;
import java.util.Locale;
import java.util.UUID;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.util.HtmlUtils;
import org.springframework.web.util.UriComponentsBuilder;

/**
 * The hosted checkout page of the simulated provider. In production this page belongs to the provider;
 * here it lets reviewers click "pay" or "cancel" and exercise the exact same signed-callback path.
 */
@Hidden
@RestController
class SandboxCheckoutController {

    private final PaymentService payments;
    private final SandboxGateway gateway;

    SandboxCheckoutController(PaymentService payments, SandboxGateway gateway) {
        this.payments = payments;
        this.gateway = gateway;
    }

    @GetMapping(value = "/sandbox/checkout/{paymentId}", produces = MediaType.TEXT_HTML_VALUE)
    String page(@PathVariable UUID paymentId) {
        Payment p = payments.get(paymentId);
        String amount = NumberFormat.getInstance(Locale.of("vi", "VN")).format(p.getAmount()) + "đ";
        String code = HtmlUtils.htmlEscape(p.getReferenceCode());
        String state = p.isPending() ? "" : "<p class=note>Giao dịch đã được xử lý (" + p.getStatus() + ").</p>";
        return """
                <!doctype html><html lang="vi"><head><meta charset="utf-8">
                <meta name="viewport" content="width=device-width,initial-scale=1"><title>Vivu Pay Sandbox</title>
                <style>body{font-family:system-ui,sans-serif;background:#F4F6F8;display:grid;place-items:center;min-height:100vh;margin:0}
                .card{background:#fff;border-radius:16px;padding:32px;width:360px;box-shadow:0 8px 24px rgba(0,0,0,.08)}
                h1{font-size:18px;margin:0 0 4px}.muted{color:#6B7280;font-size:14px}.amount{font-size:32px;font-weight:700;color:#00988F;margin:20px 0}
                button{width:100%%;padding:14px;border-radius:12px;border:0;font-size:16px;font-weight:600;cursor:pointer;margin-top:10px}
                .pay{background:#00988F;color:#fff}.cancel{background:#fff;color:#111827;border:1px solid #E5E7EB}
                .badge{display:inline-block;background:#FFF4EC;color:#FF7A1A;border-radius:6px;padding:2px 8px;font-size:12px;font-weight:600}
                .note{color:#B45309}</style></head><body><div class="card">
                <span class="badge">SANDBOX – không trừ tiền thật</span>
                <h1 style="margin-top:12px">Vivu Pay</h1><div class="muted">Đơn %s</div>
                <div class="amount">%s</div>%s
                <form method="post" action="/sandbox/checkout/%s?outcome=success"><button class="pay">Thanh toán thành công</button></form>
                <form method="post" action="/sandbox/checkout/%s?outcome=cancel"><button class="cancel">Huỷ / thanh toán thất bại</button></form>
                </div></body></html>
                """.formatted(code, amount, state, paymentId, paymentId);
    }

    @PostMapping("/sandbox/checkout/{paymentId}")
    ResponseEntity<Void> complete(@PathVariable UUID paymentId, @RequestParam String outcome) {
        Payment p = payments.get(paymentId);
        boolean success = "success".equals(outcome);
        if (p.isPending()) {
            // Simulates the provider's server-to-server notification (IPN) with a signed payload.
            payments.handleCallback(PaymentMethod.SANDBOX, gateway.signedCallback(p, success));
        }
        URI back = UriComponentsBuilder.fromUriString(p.getReturnUrl())
                .queryParam("paymentId", paymentId)
                .queryParam("status", success ? "success" : "failed")
                .build().toUri();
        return ResponseEntity.status(HttpStatus.SEE_OTHER).location(back).build();
    }
}
