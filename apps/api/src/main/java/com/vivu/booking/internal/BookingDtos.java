package com.vivu.booking.internal;

import com.vivu.booking.BookingStatus;
import com.vivu.payment.PaymentMethod;
import jakarta.validation.Valid;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;
import java.time.Instant;
import java.time.LocalDate;
import java.util.List;
import java.util.UUID;

final class BookingDtos {

    private BookingDtos() {
    }

    record CreateBookingRequest(
            @NotNull UUID roomTypeId,
            @NotNull LocalDate checkIn,
            @NotNull LocalDate checkOut,
            @Min(1) @Max(10) int rooms,
            @Min(1) @Max(30) int guests,
            @NotNull @Valid Guest guest,
            @Size(max = 500) String specialRequests,
            @Size(max = 20) String voucherCode) {
    }

    record Guest(
            @NotBlank @Size(max = 120) String fullName,
            @NotBlank @Email String email,
            @NotBlank @Pattern(regexp = "^0\\d{9}$", message = "Số điện thoại không hợp lệ") String phone) {
    }

    record StartPaymentRequest(@NotNull PaymentMethod method, @NotBlank @Size(max = 500) String returnUrl) {
    }

    record CancelRequest(@Size(max = 255) String reason) {
    }

    record PaymentSessionResponse(UUID paymentId, PaymentMethod method, String redirectUrl) {
    }

    record BookingResponse(UUID id, String code, BookingStatus status, UUID propertyId, String propertyName,
                           UUID roomTypeId, String roomTypeName, LocalDate checkIn, LocalDate checkOut, int nights,
                           int rooms, int guests, String guestName, String guestEmail, String guestPhone,
                           String specialRequests, long subtotal, String voucherCode, long discount, long taxes,
                           long total, String currency,
                           Instant expiresAt, Instant freeCancellationUntil, Instant createdAt, Instant confirmedAt,
                           Instant cancelledAt, String cancellationReason, Long refundAmount) {

        static BookingResponse from(Booking b) {
            return new BookingResponse(b.getId(), b.getCode(), b.getStatus(), b.getPropertyId(), b.getPropertyName(),
                    b.getRoomTypeId(), b.getRoomTypeName(), b.getCheckIn(), b.getCheckOut(), b.nights(), b.getRooms(),
                    b.getGuests(), b.getGuestName(), b.getGuestEmail(), b.getGuestPhone(), b.getSpecialRequests(),
                    b.getSubtotal(), b.getVoucherCode(), b.getDiscount(), b.getTaxes(), b.getTotal(), b.getCurrency(), b.getExpiresAt(),
                    b.getFreeCancellationUntil(), b.getCreatedAt(), b.getConfirmedAt(), b.getCancelledAt(),
                    b.getCancellationReason(), b.getRefundAmount());
        }
    }

    record BookingPage(List<BookingResponse> items, int page, int size, long total) {
    }
}
