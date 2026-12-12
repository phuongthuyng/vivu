package com.vivu.payment.internal;

import com.vivu.payment.PaymentApi;
import com.vivu.payment.PaymentFailed;
import com.vivu.payment.PaymentMethod;
import com.vivu.payment.PaymentSucceeded;
import com.vivu.shared.error.ApiException;
import java.net.URI;
import java.time.Clock;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import java.util.function.Function;
import java.util.stream.Collectors;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.ApplicationEventPublisher;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
class PaymentService implements PaymentApi {

    private static final Logger log = LoggerFactory.getLogger(PaymentService.class);

    enum CallbackOutcome { PROCESSED, ALREADY_PROCESSED, INVALID_SIGNATURE, UNKNOWN_PAYMENT, AMOUNT_MISMATCH }

    private final PaymentRepository payments;
    private final Map<PaymentMethod, PaymentGateway> gateways;
    private final ApplicationEventPublisher events;
    private final Clock clock;
    private final List<String> allowedReturnOrigins;
    private final List<String> allowedAppSchemes;

    PaymentService(PaymentRepository payments, List<PaymentGateway> gateways, ApplicationEventPublisher events,
                   Clock clock, @Value("${vivu.cors.allowed-origins}") List<String> allowedReturnOrigins,
                   @Value("${vivu.payment.app-schemes}") List<String> allowedAppSchemes) {
        this.payments = payments;
        this.gateways = gateways.stream().collect(Collectors.toMap(PaymentGateway::method, Function.identity()));
        this.events = events;
        this.clock = clock;
        this.allowedReturnOrigins = allowedReturnOrigins;
        this.allowedAppSchemes = allowedAppSchemes;
    }

    @Override
    @Transactional
    public PaymentSession initiate(PaymentRequest req) {
        PaymentGateway gateway = gateways.get(req.method());
        if (gateway == null) {
            throw ApiException.badRequest("PAYMENT_METHOD_UNAVAILABLE", "Phương thức thanh toán chưa được bật");
        }
        requireSafeReturnUrl(req.returnUrl());
        Payment payment = payments.save(new Payment(req.product(), req.referenceId(), req.referenceCode(), req.amount(),
                req.method(), req.returnUrl(), clock.instant()));
        log.info("Payment {} created for {} ({} VND via {})", payment.getId(), req.referenceCode(), req.amount(), req.method());
        return new PaymentSession(payment.getId(), req.method(), gateway.checkoutUrl(payment, req.clientIp()));
    }

    /**
     * Handles a provider callback. Safe to call any number of times for the same payment: providers retry
     * webhooks, and the browser return URL may race with the server-to-server notification.
     */
    @Transactional
    CallbackOutcome handleCallback(PaymentMethod method, Map<String, String> params) {
        PaymentGateway gateway = gateways.get(method);
        if (gateway == null) {
            return CallbackOutcome.UNKNOWN_PAYMENT;
        }
        var callback = gateway.verify(params).orElse(null);
        if (callback == null) {
            log.warn("Rejected {} callback with invalid signature", method);
            return CallbackOutcome.INVALID_SIGNATURE;
        }
        Payment payment = payments.findById(callback.paymentId()).orElse(null);
        if (payment == null) {
            return CallbackOutcome.UNKNOWN_PAYMENT;
        }
        if (payment.getAmount() != callback.amount()) {
            log.error("Amount mismatch for payment {}: expected {} got {}", payment.getId(), payment.getAmount(), callback.amount());
            return CallbackOutcome.AMOUNT_MISMATCH;
        }
        if (!payment.isPending()) {
            return CallbackOutcome.ALREADY_PROCESSED;
        }
        if (callback.success()) {
            payment.markSucceeded(callback.providerTxnId(), clock.instant());
            // Published inside the transaction; Spring Modulith stores it (outbox) and delivers after commit.
            events.publishEvent(new PaymentSucceeded(payment.getId(), payment.getProduct(), payment.getReferenceId(), payment.getAmount(),
                    method, clock.instant()));
        } else {
            payment.markFailed(callback.failureReason());
            events.publishEvent(new PaymentFailed(payment.getId(), payment.getProduct(), payment.getReferenceId(),
                    callback.failureReason()));
        }
        return CallbackOutcome.PROCESSED;
    }

    @Override
    @Transactional
    public void refund(UUID referenceId, long amount, String reason) {
        if (amount <= 0) {
            return;
        }
        Payment paid = payments.findByReferenceIdOrderByCreatedAtDesc(referenceId).stream()
                .filter(p -> p.getStatus() == Payment.Status.SUCCEEDED || p.getStatus() == Payment.Status.PARTIALLY_REFUNDED)
                .findFirst()
                .orElseThrow(() -> ApiException.conflict("NO_REFUNDABLE_PAYMENT", "Không tìm thấy giao dịch để hoàn tiền"));
        long refundable = paid.getAmount() - paid.getRefundedAmount();
        long toRefund = Math.min(amount, refundable);
        paid.recordRefund(toRefund, gateways.get(paid.getMethod()).refundsSettleImmediately());
        log.info("Refund of {} VND recorded for payment {} ({}): {}", toRefund, paid.getId(), paid.getStatus(), reason);
    }

    @Transactional(readOnly = true)
    Payment get(UUID paymentId) {
        return payments.findById(paymentId)
                .orElseThrow(() -> ApiException.notFound("PAYMENT_NOT_FOUND", "Không tìm thấy giao dịch"));
    }

    /**
     * Prevents open redirects: customers may only be sent back to our own web front-ends or to the mobile app's
     * deep-link scheme ({@code vivu://}; Expo Go's {@code exp://} is allowed in the dev profile only).
     */
    private void requireSafeReturnUrl(String returnUrl) {
        try {
            URI uri = URI.create(returnUrl);
            String origin = uri.getScheme() + "://" + uri.getAuthority();
            boolean ok = allowedAppSchemes.contains(uri.getScheme()) || allowedReturnOrigins.contains(origin);
            if (ok) {
                return;
            }
        } catch (IllegalArgumentException ignored) {
            // fall through
        }
        throw ApiException.badRequest("INVALID_RETURN_URL", "Địa chỉ quay lại không hợp lệ");
    }
}
