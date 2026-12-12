package com.vivu.transport.internal;

import com.vivu.shared.error.ApiException;
import com.vivu.transport.TransportKind;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import jakarta.persistence.Version;
import java.time.Instant;
import java.util.Arrays;
import java.util.List;
import java.util.UUID;

/** A bus/train ticket order. Trip details are snapshotted so timetable changes never rewrite a sold ticket. */
@Entity
@Table(name = "transport_orders")
class TransportOrder {

    @Id
    private UUID id;
    private String code;
    private UUID userId;
    private String idempotencyKey;
    private UUID tripId;
    @Enumerated(EnumType.STRING)
    private TransportKind kind;
    private String operatorName;
    private String tripCode;
    private String route;
    private Instant departsAt;
    private Instant arrivesAt;
    private String seats;
    private String passengerName;
    private String passengerPhone;
    private String passengerEmail;
    private long total;
    @Enumerated(EnumType.STRING)
    private TicketStatus status;
    private Instant expiresAt;
    private Instant createdAt;
    private Instant confirmedAt;
    private Instant cancelledAt;
    private Long refundAmount;
    @Version
    private long version;

    protected TransportOrder() {
    }

    TransportOrder(String code, UUID userId, String idempotencyKey, TransportQueries.TripSummary trip, List<String> seats,
                   String passengerName, String passengerPhone, String passengerEmail, long total, Instant expiresAt,
                   Instant now) {
        this.id = UUID.randomUUID();
        this.code = code;
        this.userId = userId;
        this.idempotencyKey = idempotencyKey;
        this.tripId = trip.id();
        this.kind = trip.kind();
        this.operatorName = trip.operator();
        this.tripCode = trip.code();
        this.route = trip.originCity() + " (" + trip.originStation() + ") → " + trip.destinationCity() + " (" + trip.destinationStation() + ")";
        this.departsAt = trip.departsAt();
        this.arrivesAt = trip.arrivesAt();
        this.seats = String.join(",", seats);
        this.passengerName = passengerName;
        this.passengerPhone = passengerPhone;
        this.passengerEmail = passengerEmail;
        this.total = total;
        this.status = TicketStatus.PENDING_PAYMENT;
        this.expiresAt = expiresAt;
        this.createdAt = now;
    }

    void confirm(Instant now) {
        transition(TicketStatus.CONFIRMED);
        confirmedAt = now;
    }

    void expire() {
        transition(TicketStatus.EXPIRED);
    }

    void cancel(long refund, Instant now) {
        transition(TicketStatus.CANCELLED);
        refundAmount = refund;
        cancelledAt = now;
    }

    void recordLatePaymentRefund(long amount) {
        refundAmount = amount;
    }

    private void transition(TicketStatus target) {
        if (!status.next().contains(target)) {
            throw ApiException.conflict("INVALID_ORDER_STATE", "Không thể chuyển vé từ " + status + " sang " + target);
        }
        status = target;
    }

    String holdRef() {
        return code;
    }

    List<String> seatList() {
        return Arrays.asList(seats.split(","));
    }

    UUID getId() { return id; }
    String getCode() { return code; }
    UUID getUserId() { return userId; }
    UUID getTripId() { return tripId; }
    TransportKind getKind() { return kind; }
    String getOperatorName() { return operatorName; }
    String getTripCode() { return tripCode; }
    String getRoute() { return route; }
    Instant getDepartsAt() { return departsAt; }
    Instant getArrivesAt() { return arrivesAt; }
    String getPassengerName() { return passengerName; }
    String getPassengerPhone() { return passengerPhone; }
    String getPassengerEmail() { return passengerEmail; }
    long getTotal() { return total; }
    TicketStatus getStatus() { return status; }
    Instant getExpiresAt() { return expiresAt; }
    Instant getCreatedAt() { return createdAt; }
    Instant getConfirmedAt() { return confirmedAt; }
    Long getRefundAmount() { return refundAmount; }
}
