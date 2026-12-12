package com.vivu.transport.internal;

import com.vivu.payment.PaymentApi;
import com.vivu.payment.ProductType;
import com.vivu.shared.error.ApiException;
import com.vivu.shared.ids.Codes;
import com.vivu.transport.TicketConfirmed;
import com.vivu.transport.TransportKind;
import com.vivu.transport.internal.TransportDtos.CreateTicketOrderRequest;
import com.vivu.transport.internal.TransportDtos.TicketOrderResponse;
import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.util.List;
import java.util.UUID;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.context.ApplicationEventPublisher;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.transaction.support.TransactionTemplate;

@Service
class TransportOrderService {

    private static final Logger log = LoggerFactory.getLogger(TransportOrderService.class);
    static final Duration HOLD = Duration.ofMinutes(10);
    /** Free cancellation (minus a 10% fee) until 24 hours before departure. */
    static final Duration CANCELLATION_CUTOFF = Duration.ofHours(24);

    private final TransportOrderRepository orders;
    private final TransportQueries queries;
    private final SeatInventory seats;
    private final PaymentApi payments;
    private final ApplicationEventPublisher events;
    private final TransactionTemplate tx;
    private final Clock clock;

    TransportOrderService(TransportOrderRepository orders, TransportQueries queries, SeatInventory seats,
                          PaymentApi payments, ApplicationEventPublisher events, TransactionTemplate tx, Clock clock) {
        this.orders = orders;
        this.queries = queries;
        this.seats = seats;
        this.payments = payments;
        this.events = events;
        this.tx = tx;
        this.clock = clock;
    }

    /** Holds the chosen seats for 10 minutes. Idempotent per (user, Idempotency-Key). */
    TicketOrderResponse create(UUID userId, String idempotencyKey, CreateTicketOrderRequest req) {
        var existing = orders.findByUserIdAndIdempotencyKey(userId, idempotencyKey);
        if (existing.isPresent()) {
            return TicketOrderResponse.from(existing.get());
        }
        try {
            return tx.execute(s -> TicketOrderResponse.from(createInTransaction(userId, idempotencyKey, req)));
        } catch (DataIntegrityViolationException race) {
            return orders.findByUserIdAndIdempotencyKey(userId, idempotencyKey).map(TicketOrderResponse::from).orElseThrow(() -> race);
        }
    }

    private TransportOrder createInTransaction(UUID userId, String idempotencyKey, CreateTicketOrderRequest req) {
        List<String> seatNos = req.seats().stream().map(String::trim).distinct().sorted().toList();
        var trip = queries.trip(req.tripId())
                .orElseThrow(() -> ApiException.notFound("TRIP_NOT_FOUND", "Không tìm thấy chuyến"))
                .trip();
        Instant now = clock.instant();
        if (!trip.departsAt().isAfter(now.plus(Duration.ofMinutes(30)))) {
            throw ApiException.conflict("TRIP_CLOSED", "Chuyến đã ngừng bán vé");
        }
        if (!seats.allBelongToTrip(trip.id(), seatNos)) {
            throw ApiException.badRequest("UNKNOWN_SEAT", "Ghế không thuộc chuyến này");
        }
        String code = Codes.next(trip.kind() == TransportKind.BUS ? "VB" : "VT");
        Instant expiresAt = now.plus(HOLD);
        long total = seats.hold(trip.id(), seatNos, code, expiresAt, now);
        TransportOrder order = orders.save(new TransportOrder(code, userId, idempotencyKey, trip, seatNos,
                req.passengerName().trim(), req.passengerPhone(), req.passengerEmail().trim().toLowerCase(), total, expiresAt, now));
        orders.flush();
        log.info("Ticket order {} holds {} on {}", code, seatNos, trip.code());
        return order;
    }

    @Transactional(readOnly = true)
    TicketOrderResponse get(UUID userId, String code) {
        return TicketOrderResponse.from(owned(userId, code));
    }

    @Transactional(readOnly = true)
    List<TicketOrderResponse> mine(UUID userId) {
        return orders.findTop50ByUserIdOrderByCreatedAtDesc(userId).stream().map(TicketOrderResponse::from).toList();
    }

    @Transactional
    PaymentApi.PaymentSession startPayment(UUID userId, String code, TransportDtos.TicketPaymentRequest req, String ip) {
        TransportOrder o = owned(userId, code);
        if (o.getStatus() != TicketStatus.PENDING_PAYMENT || !clock.instant().isBefore(o.getExpiresAt())) {
            throw ApiException.conflict("PAYMENT_WINDOW_CLOSED", "Vé đã hết thời gian giữ chỗ hoặc không còn chờ thanh toán");
        }
        var product = o.getKind() == TransportKind.BUS ? ProductType.BUS : ProductType.TRAIN;
        return payments.initiate(new PaymentApi.PaymentRequest(product, o.getId(), o.getCode(), o.getTotal(), req.method(),
                req.returnUrl(), ip));
    }

    @Transactional
    void onPaymentSucceeded(UUID orderId, long amount) {
        TransportOrder o = orders.findById(orderId).orElse(null);
        if (o == null || o.getStatus() == TicketStatus.CONFIRMED) {
            return;
        }
        if (o.getStatus() == TicketStatus.PENDING_PAYMENT && seats.confirm(o.getTripId(), o.holdRef(), o.seatList().size())) {
            o.confirm(clock.instant());
            events.publishEvent(new TicketConfirmed(o.getId(), o.getCode(), o.getKind(), o.getPassengerName(),
                    o.getPassengerEmail(), o.getOperatorName(), o.getTripCode(), o.getRoute(), o.getDepartsAt(),
                    o.seatList(), o.getTotal()));
            log.info("Ticket order {} confirmed", o.getCode());
            return;
        }
        // The hold was lost (or the order was cancelled/expired): never keep money for a seat we cannot give.
        if (o.getStatus() == TicketStatus.PENDING_PAYMENT) {
            seats.release(o.getTripId(), o.holdRef());
            o.expire();
        }
        o.recordLatePaymentRefund(amount);
        payments.refund(o.getId(), amount, "Ghế không còn giữ cho đơn " + o.getCode());
        log.warn("Late payment for ticket order {} refunded", o.getCode());
    }

    @Transactional
    TicketOrderResponse cancel(UUID userId, String code) {
        TransportOrder o = owned(userId, code);
        Instant now = clock.instant();
        long refund = 0;
        if (o.getStatus() == TicketStatus.CONFIRMED) {
            if (now.isAfter(o.getDepartsAt().minus(CANCELLATION_CUTOFF))) {
                throw ApiException.conflict("CANCELLATION_TOO_LATE", "Chỉ huỷ được trước giờ khởi hành 24 tiếng");
            }
            refund = refundFor(o.getTotal());
        }
        o.cancel(refund, now);
        seats.release(o.getTripId(), o.holdRef());
        payments.refund(o.getId(), refund, "Huỷ vé " + o.getCode());
        return TicketOrderResponse.from(o);
    }

    /** 90% back, 10% cancellation fee, rounded down to whole thousand đồng. */
    static long refundFor(long total) {
        return total * 9 / 10 / 1000 * 1000;
    }

    @Transactional
    int expireOverdue() {
        List<UUID> ids = orders.lockOverdue(clock.instant());
        for (TransportOrder o : orders.findAllById(ids)) {
            o.expire();
            seats.release(o.getTripId(), o.holdRef());
        }
        return ids.size();
    }

    private TransportOrder owned(UUID userId, String code) {
        return orders.findByCode(code).filter(o -> o.getUserId().equals(userId))
                .orElseThrow(() -> ApiException.notFound("ORDER_NOT_FOUND", "Không tìm thấy vé"));
    }
}
