package com.vivu.transport.internal;

import com.vivu.payment.PaymentMethod;
import com.vivu.transport.TransportKind;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;
import java.time.Instant;
import java.util.List;
import java.util.UUID;

final class TransportDtos {

    private TransportDtos() {
    }

    record CreateTicketOrderRequest(
            @NotNull UUID tripId,
            @NotEmpty @Size(max = 6, message = "Mỗi đơn tối đa 6 ghế") List<@NotBlank String> seats,
            @NotBlank @Size(max = 120) String passengerName,
            @NotBlank @Pattern(regexp = "^0\\d{9}$", message = "Số điện thoại không hợp lệ") String passengerPhone,
            @NotBlank @Email String passengerEmail) {
    }

    record TicketPaymentRequest(@NotNull PaymentMethod method, @NotBlank @Size(max = 500) String returnUrl) {
    }

    record TicketPaymentSession(UUID paymentId, PaymentMethod method, String redirectUrl) {
    }

    record TicketOrderResponse(UUID id, String code, String status, TransportKind kind, UUID tripId, String operatorName,
                         String tripCode, String route, Instant departsAt, Instant arrivesAt, List<String> seats,
                         String passengerName, String passengerPhone, String passengerEmail, long total,
                         Instant expiresAt, Instant createdAt, Instant confirmedAt, Long refundAmount) {
        static TicketOrderResponse from(TransportOrder o) {
            return new TicketOrderResponse(o.getId(), o.getCode(), o.getStatus().name(), o.getKind(), o.getTripId(),
                    o.getOperatorName(), o.getTripCode(), o.getRoute(), o.getDepartsAt(), o.getArrivesAt(), o.seatList(),
                    o.getPassengerName(), o.getPassengerPhone(), o.getPassengerEmail(), o.getTotal(), o.getExpiresAt(),
                    o.getCreatedAt(), o.getConfirmedAt(), o.getRefundAmount());
        }
    }
}
