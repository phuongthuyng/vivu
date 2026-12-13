package com.vivu.booking.internal;

import com.vivu.booking.BookingCancelled;
import com.vivu.booking.BookingConfirmed;
import com.vivu.booking.BookingStatus;
import com.vivu.booking.internal.BookingDtos.BookingResponse;
import com.vivu.booking.internal.BookingDtos.CreateBookingRequest;
import com.vivu.catalog.CatalogApi;
import com.vivu.inventory.InventoryApi;
import com.vivu.payment.PaymentApi;
import com.vivu.promotion.PromotionApi;
import com.vivu.payment.ProductType;
import com.vivu.shared.error.ApiException;
import com.vivu.shared.time.StayDates;
import java.time.Clock;
import java.time.Instant;
import java.time.LocalDate;
import java.util.List;
import java.util.UUID;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.context.ApplicationEventPublisher;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.data.domain.PageRequest;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.transaction.support.TransactionTemplate;

@Service
class BookingService {

    private static final Logger log = LoggerFactory.getLogger(BookingService.class);

    private final BookingRepository bookings;
    private final CatalogApi catalog;
    private final InventoryApi inventory;
    private final PaymentApi payments;
    private final PromotionApi promotions;
    private final ApplicationEventPublisher events;
    private final BookingProperties props;
    private final TransactionTemplate tx;
    private final Clock clock;

    BookingService(BookingRepository bookings, CatalogApi catalog, InventoryApi inventory, PaymentApi payments,
                   PromotionApi promotions, ApplicationEventPublisher events, BookingProperties props, TransactionTemplate tx, Clock clock) {
        this.bookings = bookings;
        this.catalog = catalog;
        this.inventory = inventory;
        this.payments = payments;
        this.promotions = promotions;
        this.events = events;
        this.props = props;
        this.tx = tx;
        this.clock = clock;
    }

    /**
     * Creates a booking and holds the rooms in one transaction. Idempotent per (user, Idempotency-Key):
     * a retried request (flaky mobile network, double tap) returns the original booking instead of a second one.
     */
    BookingResponse create(UUID userId, String idempotencyKey, CreateBookingRequest req) {
        var existing = bookings.findByUserIdAndIdempotencyKey(userId, idempotencyKey);
        if (existing.isPresent()) {
            return BookingResponse.from(existing.get());
        }
        try {
            return tx.execute(status -> BookingResponse.from(createInTransaction(userId, idempotencyKey, req)));
        } catch (DataIntegrityViolationException race) {
            // Two identical requests raced; the loser's transaction (including its hold) was rolled back.
            return bookings.findByUserIdAndIdempotencyKey(userId, idempotencyKey).map(BookingResponse::from)
                    .orElseThrow(() -> race);
        }
    }

    private Booking createInTransaction(UUID userId, String idempotencyKey, CreateBookingRequest req) {
        StayDates dates = StayDates.of(req.checkIn(), req.checkOut(), clock);
        var room = catalog.findRoomType(req.roomTypeId()).filter(CatalogApi.RoomTypeSnapshot::bookable)
                .orElseThrow(() -> ApiException.notFound("ROOM_TYPE_NOT_FOUND", "Không tìm thấy loại phòng"));
        if (req.guests() > room.maxOccupancy() * req.rooms()) {
            throw ApiException.badRequest("TOO_MANY_GUESTS",
                    "Mỗi phòng tối đa " + room.maxOccupancy() + " khách, vui lòng chọn thêm phòng");
        }
        Instant now = clock.instant();
        Instant expiresAt = now.plus(props.holdTtl());
        String code = BookingCodeGenerator.next();
        var hold = inventory.hold(room.roomTypeId(), dates.checkIn(), dates.checkOut(), req.rooms(), expiresAt, code);
        UUID bookingId = UUID.randomUUID();
        String voucher = blankToNull(req.voucherCode());
        long discount = voucher == null ? 0
                : promotions.redeem(voucher, userId, "HOTEL", hold.totalPrice(), bookingId).discount();
        var price = Pricing.of(hold.totalPrice(), discount, props.taxRatePercent());
        Instant freeCancelUntil = dates.checkIn().atTime(room.checkInTime()).atZone(StayDates.VIETNAM).toInstant()
                .minusSeconds(room.freeCancellationHours() * 3600L);

        Booking booking = bookings.save(new Booking(new Booking.Draft(bookingId,
                voucher == null ? null : voucher.toUpperCase(), code, userId, idempotencyKey, room.propertyId(),
                room.roomTypeId(), room.propertyName(), room.roomTypeName(), dates.checkIn(), dates.checkOut(),
                req.rooms(), req.guests(), req.guest().fullName().trim(), req.guest().email().trim().toLowerCase(),
                req.guest().phone(), blankToNull(req.specialRequests()), price, hold.holdId(), expiresAt,
                freeCancelUntil.isAfter(now) ? freeCancelUntil : null, now)));
        bookings.flush(); // surface idempotency-key conflicts inside this transaction
        log.info("Booking {} created (hold {}, total {} VND)", code, hold.holdId(), price.total());
        return booking;
    }

    @Transactional(readOnly = true)
    BookingResponse get(UUID userId, String code) {
        return BookingResponse.from(owned(userId, code));
    }

    @Transactional(readOnly = true)
    BookingDtos.BookingPage mine(UUID userId, int page, int size) {
        var result = bookings.findByUserIdOrderByCreatedAtDesc(userId, PageRequest.of(page, size));
        return new BookingDtos.BookingPage(result.map(BookingResponse::from).getContent(), page, size,
                result.getTotalElements());
    }

    @Transactional
    PaymentApi.PaymentSession startPayment(UUID userId, String code, BookingDtos.StartPaymentRequest req, String clientIp) {
        Booking b = owned(userId, code);
        if (!b.isPaymentWindowOpen(clock.instant())) {
            throw ApiException.conflict("PAYMENT_WINDOW_CLOSED", "Đơn đã hết thời gian giữ chỗ hoặc không còn chờ thanh toán");
        }
        return payments.initiate(new PaymentApi.PaymentRequest(ProductType.HOTEL, b.getId(), b.getCode(), b.getTotal(), req.method(),
                req.returnUrl(), clientIp));
    }

    @Transactional
    BookingResponse cancelByCustomer(UUID userId, String code, String reason) {
        return BookingResponse.from(cancel(owned(userId, code), reason == null ? "Khách huỷ" : reason));
    }

    /** Applies the cancellation policy, gives the rooms back and refunds what is due. */
    private Booking cancel(Booking b, String reason) {
        Instant now = clock.instant();
        if (b.getStatus() == BookingStatus.CONFIRMED && !LocalDate.now(clock.withZone(StayDates.VIETNAM)).isBefore(b.getCheckIn())) {
            throw ApiException.conflict("CANCELLATION_TOO_LATE", "Không thể huỷ từ ngày nhận phòng, vui lòng liên hệ hỗ trợ");
        }
        boolean paid = b.getStatus() == BookingStatus.CONFIRMED;
        boolean free = b.getFreeCancellationUntil() != null && now.isBefore(b.getFreeCancellationUntil());
        long refund = paid ? Pricing.refundFor(b.getTotal(), free) : 0;
        b.cancel(reason, refund, now);
        inventory.release(b.getHoldId());
        if (!paid) {
            promotions.release(b.getId()); // unpaid: the customer gets the voucher back
        }
        payments.refund(b.getId(), refund, "Huỷ đơn " + b.getCode());
        events.publishEvent(new BookingCancelled(b.getId(), b.getCode(), b.getGuestName(), b.getGuestEmail(),
                b.getPropertyName(), refund, reason));
        log.info("Booking {} cancelled, refund {} VND", b.getCode(), refund);
        return b;
    }

    /** Called (asynchronously, after commit, with retries) when the payment module reports a success. */
    @Transactional
    void onPaymentSucceeded(UUID bookingId, long amount) {
        Booking b = bookings.findById(bookingId).orElse(null);
        if (b == null) {
            log.error("Payment received for unknown booking {}", bookingId);
            return;
        }
        if (b.getStatus() == BookingStatus.CONFIRMED) {
            return; // duplicate delivery
        }
        if (b.getStatus() == BookingStatus.PENDING_PAYMENT && inventory.confirm(b.getHoldId())) {
            b.confirm(clock.instant());
            events.publishEvent(new BookingConfirmed(b.getId(), b.getCode(), b.getUserId(), b.getGuestName(),
                    b.getGuestEmail(), b.getPropertyName(), b.getRoomTypeName(), b.getCheckIn(), b.getCheckOut(),
                    b.getRooms(), b.getTotal()));
            log.info("Booking {} confirmed", b.getCode());
            return;
        }
        // Paid too late (hold already gone) or after cancellation: never keep money for a room we cannot give.
        if (b.getStatus() == BookingStatus.PENDING_PAYMENT) {
            b.expire();
        }
        b.recordLatePaymentRefund(amount);
        payments.refund(b.getId(), amount, "Thanh toán sau khi đơn " + b.getCode() + " đã hết hạn");
        log.warn("Late payment for booking {} ({}) refunded", b.getCode(), b.getStatus());
    }

    /** Expires unpaid bookings and frees their rooms. Safe to run on many instances at once. */
    @Transactional
    int expireOverdue() {
        List<UUID> ids = bookings.lockOverdue(clock.instant());
        for (Booking b : bookings.findAllById(ids)) {
            b.expire();
            inventory.release(b.getHoldId());
            promotions.release(b.getId());
        }
        return ids.size();
    }

    private Booking owned(UUID userId, String code) {
        // Same 404 for "not found" and "not yours" so booking codes cannot be probed.
        return bookings.findByCode(code).filter(b -> b.getUserId().equals(userId))
                .orElseThrow(() -> ApiException.notFound("BOOKING_NOT_FOUND", "Không tìm thấy đơn đặt chỗ"));
    }

    private static String blankToNull(String s) {
        return s == null || s.isBlank() ? null : s.trim();
    }
}
