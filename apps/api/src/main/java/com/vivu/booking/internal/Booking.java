package com.vivu.booking.internal;

import com.vivu.booking.BookingStatus;
import com.vivu.shared.error.ApiException;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import jakarta.persistence.Version;
import java.time.Instant;
import java.time.LocalDate;
import java.time.temporal.ChronoUnit;
import java.util.UUID;

/**
 * Aggregate root. Names, prices and the cancellation deadline are copied at booking time so later
 * changes to the catalogue never alter what the customer agreed to.
 */
@Entity
@Table(name = "bookings")
class Booking {

    @Id
    private UUID id;
    private String code;
    private UUID userId;
    private String idempotencyKey;
    private UUID propertyId;
    private UUID roomTypeId;
    private String propertyName;
    private String roomTypeName;
    private LocalDate checkIn;
    private LocalDate checkOut;
    private int rooms;
    private int guests;
    private String guestName;
    private String guestEmail;
    private String guestPhone;
    private String specialRequests;
    private long subtotal;
    private String voucherCode;
    private long discount;
    private long taxes;
    private long total;
    private String currency;
    @Enumerated(EnumType.STRING)
    private BookingStatus status;
    private UUID holdId;
    private Instant expiresAt;
    private Instant freeCancellationUntil;
    private Instant createdAt;
    private Instant confirmedAt;
    private Instant cancelledAt;
    private String cancellationReason;
    private Long refundAmount;
    @Version
    private long version;

    protected Booking() {
    }

    Booking(Draft d) {
        this.id = d.id();
        this.code = d.code();
        this.userId = d.userId();
        this.idempotencyKey = d.idempotencyKey();
        this.propertyId = d.propertyId();
        this.roomTypeId = d.roomTypeId();
        this.propertyName = d.propertyName();
        this.roomTypeName = d.roomTypeName();
        this.checkIn = d.checkIn();
        this.checkOut = d.checkOut();
        this.rooms = d.rooms();
        this.guests = d.guests();
        this.guestName = d.guestName();
        this.guestEmail = d.guestEmail();
        this.guestPhone = d.guestPhone();
        this.specialRequests = d.specialRequests();
        this.subtotal = d.price().subtotal();
        this.voucherCode = d.voucherCode();
        this.discount = d.price().discount();
        this.taxes = d.price().taxes();
        this.total = d.price().total();
        this.currency = "VND";
        this.status = BookingStatus.PENDING_PAYMENT;
        this.holdId = d.holdId();
        this.expiresAt = d.expiresAt();
        this.freeCancellationUntil = d.freeCancellationUntil();
        this.createdAt = d.now();
    }

    record Draft(UUID id, String voucherCode, String code, UUID userId, String idempotencyKey, UUID propertyId, UUID roomTypeId,
                 String propertyName, String roomTypeName, LocalDate checkIn, LocalDate checkOut, int rooms,
                 int guests, String guestName, String guestEmail, String guestPhone, String specialRequests,
                 Pricing.Price price, UUID holdId, Instant expiresAt, Instant freeCancellationUntil, Instant now) {
    }

    void confirm(Instant now) {
        transitionTo(BookingStatus.CONFIRMED);
        this.confirmedAt = now;
    }

    void expire() {
        transitionTo(BookingStatus.EXPIRED);
    }

    void cancel(String reason, long refund, Instant now) {
        transitionTo(BookingStatus.CANCELLED);
        this.cancellationReason = reason;
        this.refundAmount = refund;
        this.cancelledAt = now;
    }

    /** A payment arrived for a booking that can no longer be fulfilled; the money goes back. */
    void recordLatePaymentRefund(long amount) {
        this.refundAmount = amount;
    }

    boolean isPaymentWindowOpen(Instant now) {
        return status == BookingStatus.PENDING_PAYMENT && now.isBefore(expiresAt);
    }

    private void transitionTo(BookingStatus target) {
        if (!status.canTransitionTo(target)) {
            throw ApiException.conflict("INVALID_BOOKING_STATE",
                    "Không thể chuyển đơn từ trạng thái " + status + " sang " + target);
        }
        this.status = target;
    }

    int nights() {
        return (int) ChronoUnit.DAYS.between(checkIn, checkOut);
    }

    UUID getId() { return id; }
    String getCode() { return code; }
    UUID getUserId() { return userId; }
    UUID getPropertyId() { return propertyId; }
    UUID getRoomTypeId() { return roomTypeId; }
    String getPropertyName() { return propertyName; }
    String getRoomTypeName() { return roomTypeName; }
    LocalDate getCheckIn() { return checkIn; }
    LocalDate getCheckOut() { return checkOut; }
    int getRooms() { return rooms; }
    int getGuests() { return guests; }
    String getGuestName() { return guestName; }
    String getGuestEmail() { return guestEmail; }
    String getGuestPhone() { return guestPhone; }
    String getSpecialRequests() { return specialRequests; }
    long getSubtotal() { return subtotal; }
    String getVoucherCode() { return voucherCode; }
    long getDiscount() { return discount; }
    long getTaxes() { return taxes; }
    long getTotal() { return total; }
    String getCurrency() { return currency; }
    BookingStatus getStatus() { return status; }
    UUID getHoldId() { return holdId; }
    Instant getExpiresAt() { return expiresAt; }
    Instant getFreeCancellationUntil() { return freeCancellationUntil; }
    Instant getCreatedAt() { return createdAt; }
    Instant getConfirmedAt() { return confirmedAt; }
    Instant getCancelledAt() { return cancelledAt; }
    String getCancellationReason() { return cancellationReason; }
    Long getRefundAmount() { return refundAmount; }
}
