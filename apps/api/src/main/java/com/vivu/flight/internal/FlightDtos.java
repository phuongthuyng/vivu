package com.vivu.flight.internal;

import com.vivu.payment.PaymentMethod;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;
import java.time.Instant;
import java.util.List;
import java.util.UUID;

final class FlightDtos {

    private FlightDtos() {
    }

    record AirportResponse(String code, String city, String name) {
    }

    record CreateFlightOrderRequest(
            @NotBlank @Size(max = 300) String offerId,
            /* The price the customer saw; if the airline changed it, the API answers 409 FARE_CHANGED. */
            @NotNull @Min(1) Long expectedPricePerAdult,
            @NotEmpty @Size(max = 9) List<@NotBlank @Size(max = 80) String> passengers,
            @NotBlank @Email String contactEmail,
            @NotBlank @Pattern(regexp = "^0\\d{9}$", message = "Số điện thoại không hợp lệ") String contactPhone) {
    }

    record FlightPaymentRequest(@NotNull PaymentMethod method, @NotBlank @Size(max = 500) String returnUrl) {
    }

    record FlightPaymentSession(UUID paymentId, PaymentMethod method, String redirectUrl) {
    }

    record FlightOrderResponse(UUID id, String code, String status, String pnr, String airline, String flightNumber,
                         String origin, String destination, Instant departsAt, Instant arrivesAt, String fareFamily,
                         String baggage, List<String> passengers, List<String> ticketNumbers, String contactEmail,
                         long pricePerAdult, long total, Instant expiresAt, Instant createdAt, Instant ticketedAt,
                         String failureReason, Long refundAmount) {
        static FlightOrderResponse from(FlightOrder o) {
            return new FlightOrderResponse(o.getId(), o.getCode(), o.getStatus(), o.getPnr(), o.getAirline(), o.getFlightNumber(),
                    o.getOrigin(), o.getDestination(), o.getDepartsAt(), o.getArrivesAt(), o.getFareFamily(), o.getBaggage(),
                    o.passengerList(), o.ticketList(), o.getContactEmail(), o.getPricePerAdult(), o.getTotal(),
                    o.getExpiresAt(), o.getCreatedAt(), o.getTicketedAt(), o.getFailureReason(), o.getRefundAmount());
        }
    }
}
