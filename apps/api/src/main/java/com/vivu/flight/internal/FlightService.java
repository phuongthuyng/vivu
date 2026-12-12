package com.vivu.flight.internal;

import com.vivu.flight.FlightTicketed;
import com.vivu.flight.internal.FlightDtos.FlightOrderResponse;
import com.vivu.payment.PaymentApi;
import com.vivu.payment.ProductType;
import com.vivu.shared.error.ApiException;
import com.vivu.shared.ids.Codes;
import com.vivu.shared.time.StayDates;
import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.time.LocalDate;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.context.ApplicationEventPublisher;
import org.springframework.core.retry.RetryException;
import org.springframework.core.retry.RetryPolicy;
import org.springframework.core.retry.RetryTemplate;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.transaction.support.TransactionTemplate;

/**
 * Flight booking saga: re-price → hold PNR → pay → issue tickets, with compensation (cancel PNR + refund) when
 * ticketing fails. See docs/adr/0006-flight-booking-saga.md.
 */
@Service
class FlightService {

    private static final Logger log = LoggerFactory.getLogger(FlightService.class);
    static final Duration PAYMENT_WINDOW = Duration.ofMinutes(15);
    static final long FLEX_CANCELLATION_FEE_PER_PAX = 300_000;

    private final FlightSupplier supplier;
    private final FlightOrderRepository orders;
    private final PaymentApi payments;
    private final ApplicationEventPublisher events;
    private final TransactionTemplate tx;
    private final Clock clock;
    /** Transient supplier errors are retried with exponential backoff; business errors are not. */
    private final RetryTemplate retry = new RetryTemplate(RetryPolicy.builder()
            .maxRetries(3)
            .delay(Duration.ofMillis(100))
            .multiplier(2)
            .includes(FlightSupplier.SupplierUnavailableException.class)
            .build());

    FlightService(FlightSupplier supplier, FlightOrderRepository orders, PaymentApi payments,
                  ApplicationEventPublisher events, TransactionTemplate tx, Clock clock) {
        this.supplier = supplier;
        this.orders = orders;
        this.payments = payments;
        this.events = events;
        this.tx = tx;
        this.clock = clock;
    }

    List<FlightSupplier.Offer> search(String from, String to, LocalDate date, int adults) {
        if (Airports.find(from).isEmpty() || Airports.find(to).isEmpty() || from.equalsIgnoreCase(to)) {
            throw ApiException.badRequest("INVALID_ROUTE", "Chặng bay không hợp lệ");
        }
        if (date.isBefore(LocalDate.now(clock.withZone(StayDates.VIETNAM))) || adults < 1 || adults > 9) {
            throw ApiException.badRequest("INVALID_SEARCH", "Ngày bay hoặc số hành khách không hợp lệ");
        }
        return withRetry(() -> supplier.search(from.toUpperCase(), to.toUpperCase(), date, adults));
    }

    FlightOrderResponse create(UUID userId, String idempotencyKey, FlightDtos.CreateFlightOrderRequest req) {
        var existing = orders.findByUserIdAndIdempotencyKey(userId, idempotencyKey);
        if (existing.isPresent()) {
            return FlightOrderResponse.from(existing.get());
        }
        int adults = req.passengers().size();
        // 1. Never sell at a stale price: re-validate with the airline first.
        var offer = withRetry(() -> supplier.reprice(req.offerId(), adults))
                .orElseThrow(() -> ApiException.conflict("FARE_UNAVAILABLE", "Hạng vé này vừa hết chỗ, vui lòng chọn chuyến khác"));
        if (offer.pricePerAdult() != req.expectedPricePerAdult()) {
            throw new ApiException(HttpStatus.CONFLICT, "FARE_CHANGED",
                    "Hãng vừa thay đổi giá vé, vui lòng xác nhận giá mới",
                    Map.of("newPricePerAdult", offer.pricePerAdult(), "oldPricePerAdult", req.expectedPricePerAdult()));
        }
        // 2. Hold seats at the airline (PNR) before taking money.
        var pnr = withRetry(() -> supplier.hold(offer, req.passengers()));
        Instant now = clock.instant();
        Instant expires = min(now.plus(PAYMENT_WINDOW), pnr.ticketingDeadline());
        try {
            return tx.execute(s -> {
                FlightOrder o = orders.saveAndFlush(new FlightOrder(Codes.next("VF"), userId, idempotencyKey, offer,
                        req.passengers().stream().map(String::trim).toList(), req.contactEmail().trim().toLowerCase(),
                        req.contactPhone(), pnr.locator(), expires, now));
                log.info("Flight order {} held PNR {} ({} {})", o.getCode(), pnr.locator(), offer.flightNumber(), offer.fareFamily());
                return FlightOrderResponse.from(o);
            });
        } catch (DataIntegrityViolationException race) {
            supplier.cancel(pnr.locator()); // compensate the duplicate hold
            return orders.findByUserIdAndIdempotencyKey(userId, idempotencyKey).map(FlightOrderResponse::from).orElseThrow(() -> race);
        }
    }

    @Transactional(readOnly = true)
    FlightOrderResponse get(UUID userId, String code) {
        return FlightOrderResponse.from(owned(userId, code));
    }

    @Transactional(readOnly = true)
    List<FlightOrderResponse> mine(UUID userId) {
        return orders.findTop50ByUserIdOrderByCreatedAtDesc(userId).stream().map(FlightOrderResponse::from).toList();
    }

    @Transactional
    PaymentApi.PaymentSession startPayment(UUID userId, String code, FlightDtos.FlightPaymentRequest req, String ip) {
        FlightOrder o = owned(userId, code);
        if (!o.getStatus().equals(FlightOrder.PENDING) || !clock.instant().isBefore(o.getExpiresAt())) {
            throw ApiException.conflict("PAYMENT_WINDOW_CLOSED", "Vé đã hết thời gian giữ chỗ hoặc không còn chờ thanh toán");
        }
        return payments.initiate(new PaymentApi.PaymentRequest(ProductType.FLIGHT, o.getId(), o.getCode(), o.getTotal(),
                req.method(), req.returnUrl(), ip));
    }

    /** After payment: issue tickets; if the airline refuses, compensate (cancel PNR, refund in full). */
    @Transactional
    void onPaymentSucceeded(UUID orderId, long amount) {
        FlightOrder o = orders.findById(orderId).orElse(null);
        if (o == null || !o.getStatus().equals(FlightOrder.PENDING)) {
            if (o != null && !o.getStatus().equals(FlightOrder.TICKETED)) {
                o.recordLatePaymentRefund(amount);
                payments.refund(o.getId(), amount, "Thanh toán sau khi vé " + o.getCode() + " đã huỷ/hết hạn");
            }
            return;
        }
        try {
            List<String> tickets = withRetry(() -> supplier.issueTickets(o.getPnr(), o.getAdults()));
            o.ticketed(tickets, clock.instant());
            events.publishEvent(new FlightTicketed(o.getId(), o.getCode(), o.getPnr(), o.getContactEmail(), o.passengerList(),
                    tickets, o.getAirline(), o.getFlightNumber(), o.getOrigin(), o.getDestination(), o.getDepartsAt(), o.getTotal()));
            log.info("Flight order {} ticketed: {}", o.getCode(), tickets);
        } catch (FlightSupplier.TicketingFailedException e) {
            log.warn("Ticketing failed for {}: {} — compensating", o.getCode(), e.getMessage());
            supplier.cancel(o.getPnr());
            o.ticketingFailed("Hãng bay từ chối xuất vé", amount);
            payments.refund(o.getId(), amount, "Xuất vé thất bại cho " + o.getCode());
        }
    }

    @Transactional
    FlightOrderResponse cancel(UUID userId, String code) {
        FlightOrder o = owned(userId, code);
        Instant now = clock.instant();
        long refund = 0;
        if (o.getStatus().equals(FlightOrder.TICKETED)) {
            if (now.isAfter(o.getDepartsAt().minus(Duration.ofHours(3)))) {
                throw ApiException.conflict("CANCELLATION_TOO_LATE", "Chỉ huỷ được trước giờ bay 3 tiếng");
            }
            refund = refundFor(o.getFareFamily(), o.getTotal(), o.getAdults());
            if (refund == 0) {
                throw ApiException.conflict("NON_REFUNDABLE_FARE", "Vé hạng Tiết kiệm không được hoàn huỷ");
            }
        }
        supplier.cancel(o.getPnr());
        o.cancel(refund, now);
        payments.refund(o.getId(), refund, "Huỷ vé máy bay " + o.getCode());
        return FlightOrderResponse.from(o);
    }

    /** SAVER: non-refundable. FLEX: refund minus 300.000đ per passenger. BUSINESS: full refund. */
    static long refundFor(String fareFamily, long total, int adults) {
        return switch (fareFamily) {
            case "BUSINESS" -> total;
            case "FLEX" -> Math.max(0, total - FLEX_CANCELLATION_FEE_PER_PAX * adults);
            default -> 0;
        };
    }

    @Transactional
    int expireOverdue() {
        List<UUID> ids = orders.lockOverdue(clock.instant());
        for (FlightOrder o : orders.findAllById(ids)) {
            o.expire();
            supplier.cancel(o.getPnr());
        }
        return ids.size();
    }

    private FlightOrder owned(UUID userId, String code) {
        return orders.findByCode(code).filter(o -> o.getUserId().equals(userId))
                .orElseThrow(() -> ApiException.notFound("ORDER_NOT_FOUND", "Không tìm thấy vé"));
    }

    private <T> T withRetry(java.util.function.Supplier<T> call) {
        try {
            return retry.execute(call::get);
        } catch (RetryException e) {
            Throwable cause = e.getCause() != null ? e.getCause() : e;
            if (cause instanceof RuntimeException re && !(re instanceof FlightSupplier.SupplierUnavailableException)) {
                throw re;
            }
            log.warn("Flight supplier unavailable after retries: {}", cause.getMessage());
            throw new ApiException(HttpStatus.SERVICE_UNAVAILABLE, "SUPPLIER_UNAVAILABLE",
                    "Hệ thống hãng bay đang bận, vui lòng thử lại sau ít phút");
        }
    }

    private static Instant min(Instant a, Instant b) {
        return a.isBefore(b) ? a : b;
    }
}
