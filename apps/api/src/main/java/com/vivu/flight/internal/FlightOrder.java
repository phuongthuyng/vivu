package com.vivu.flight.internal;

import com.vivu.shared.error.ApiException;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import jakarta.persistence.Version;
import java.time.Instant;
import java.util.Arrays;
import java.util.List;
import java.util.UUID;

@Entity
@Table(name = "flight_orders")
class FlightOrder {

    /** PENDING_PAYMENT → TICKETED | TICKETING_FAILED | CANCELLED | EXPIRED; TICKETED → CANCELLED. */
    static final String PENDING = "PENDING_PAYMENT", TICKETED = "TICKETED", FAILED = "TICKETING_FAILED",
            CANCELLED = "CANCELLED", EXPIRED = "EXPIRED";

    @Id
    private UUID id;
    private String code;
    private UUID userId;
    private String idempotencyKey;
    private String offerId;
    private String airline;
    private String flightNumber;
    private String origin;
    private String destination;
    private Instant departsAt;
    private Instant arrivesAt;
    private String fareFamily;
    private String baggage;
    private int adults;
    private String passengers;
    private String contactEmail;
    private String contactPhone;
    private long pricePerAdult;
    private long total;
    private String pnr;
    private String ticketNumbers;
    private String status;
    private String failureReason;
    private Instant expiresAt;
    private Instant createdAt;
    private Instant ticketedAt;
    private Instant cancelledAt;
    private Long refundAmount;
    @Version
    private long version;

    protected FlightOrder() {
    }

    FlightOrder(String code, UUID userId, String idempotencyKey, FlightSupplier.Offer offer, List<String> passengers,
                String contactEmail, String contactPhone, String pnr, Instant expiresAt, Instant now) {
        this.id = UUID.randomUUID();
        this.code = code;
        this.userId = userId;
        this.idempotencyKey = idempotencyKey;
        this.offerId = offer.offerId();
        this.airline = offer.airline();
        this.flightNumber = offer.flightNumber();
        this.origin = offer.origin();
        this.destination = offer.destination();
        this.departsAt = offer.departsAt();
        this.arrivesAt = offer.arrivesAt();
        this.fareFamily = offer.fareFamily();
        this.baggage = offer.baggage();
        this.adults = passengers.size();
        this.passengers = String.join("|", passengers);
        this.contactEmail = contactEmail;
        this.contactPhone = contactPhone;
        this.pricePerAdult = offer.pricePerAdult();
        this.total = offer.pricePerAdult() * passengers.size();
        this.pnr = pnr;
        this.status = PENDING;
        this.expiresAt = expiresAt;
        this.createdAt = now;
    }

    void ticketed(List<String> tickets, Instant now) {
        require(PENDING);
        status = TICKETED;
        ticketNumbers = String.join(",", tickets);
        ticketedAt = now;
    }

    void ticketingFailed(String reason, long refund) {
        require(PENDING);
        status = FAILED;
        failureReason = reason;
        refundAmount = refund;
    }

    void cancel(long refund, Instant now) {
        if (!status.equals(PENDING) && !status.equals(TICKETED)) {
            throw ApiException.conflict("INVALID_ORDER_STATE", "Không thể huỷ vé ở trạng thái " + status);
        }
        status = CANCELLED;
        refundAmount = refund;
        cancelledAt = now;
    }

    void expire() {
        require(PENDING);
        status = EXPIRED;
    }

    void recordLatePaymentRefund(long amount) {
        refundAmount = amount;
    }

    private void require(String expected) {
        if (!status.equals(expected)) {
            throw ApiException.conflict("INVALID_ORDER_STATE", "Vé đang ở trạng thái " + status);
        }
    }

    List<String> passengerList() { return Arrays.asList(passengers.split("\\|")); }
    List<String> ticketList() { return ticketNumbers == null ? List.of() : Arrays.asList(ticketNumbers.split(",")); }

    UUID getId() { return id; }
    String getCode() { return code; }
    UUID getUserId() { return userId; }
    String getAirline() { return airline; }
    String getFlightNumber() { return flightNumber; }
    String getOrigin() { return origin; }
    String getDestination() { return destination; }
    Instant getDepartsAt() { return departsAt; }
    Instant getArrivesAt() { return arrivesAt; }
    String getFareFamily() { return fareFamily; }
    String getBaggage() { return baggage; }
    int getAdults() { return adults; }
    String getContactEmail() { return contactEmail; }
    String getContactPhone() { return contactPhone; }
    long getPricePerAdult() { return pricePerAdult; }
    long getTotal() { return total; }
    String getPnr() { return pnr; }
    String getStatus() { return status; }
    String getFailureReason() { return failureReason; }
    Instant getExpiresAt() { return expiresAt; }
    Instant getCreatedAt() { return createdAt; }
    Instant getTicketedAt() { return ticketedAt; }
    Long getRefundAmount() { return refundAmount; }
}
