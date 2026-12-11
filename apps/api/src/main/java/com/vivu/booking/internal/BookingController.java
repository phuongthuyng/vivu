package com.vivu.booking.internal;

import com.vivu.shared.error.ApiException;
import com.vivu.shared.security.CurrentUser;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestHeader;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/v1/bookings")
@Tag(name = "Bookings")
class BookingController {

    private final BookingService bookings;

    BookingController(BookingService bookings) {
        this.bookings = bookings;
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    @Operation(summary = "Hold rooms and create a booking awaiting payment",
            description = "Requires an Idempotency-Key header; retries with the same key return the same booking.")
    BookingDtos.BookingResponse create(@RequestHeader("Idempotency-Key") String idempotencyKey,
                                       @Valid @RequestBody BookingDtos.CreateBookingRequest req) {
        if (idempotencyKey.isBlank() || idempotencyKey.length() > 80) {
            throw ApiException.badRequest("INVALID_IDEMPOTENCY_KEY", "Idempotency-Key không hợp lệ");
        }
        return bookings.create(CurrentUser.id(), idempotencyKey, req);
    }

    @GetMapping
    @Operation(summary = "My bookings, newest first")
    BookingDtos.BookingPage mine(@RequestParam(defaultValue = "0") int page,
                                 @RequestParam(defaultValue = "20") int size) {
        return bookings.mine(CurrentUser.id(), Math.max(page, 0), Math.clamp(size, 1, 50));
    }

    @GetMapping("/{code}")
    BookingDtos.BookingResponse get(@PathVariable String code) {
        return bookings.get(CurrentUser.id(), code);
    }

    @PostMapping("/{code}/payments")
    @Operation(summary = "Start a payment and get the provider checkout URL")
    BookingDtos.PaymentSessionResponse pay(@PathVariable String code,
                                           @Valid @RequestBody BookingDtos.StartPaymentRequest req,
                                           HttpServletRequest http) {
        var session = bookings.startPayment(CurrentUser.id(), code, req, http.getRemoteAddr());
        return new BookingDtos.PaymentSessionResponse(session.paymentId(), session.method(), session.redirectUrl());
    }

    @PostMapping("/{code}/cancel")
    @Operation(summary = "Cancel; refund follows the free-cancellation policy")
    BookingDtos.BookingResponse cancel(@PathVariable String code,
                                       @Valid @RequestBody(required = false) BookingDtos.CancelRequest req) {
        return bookings.cancelByCustomer(CurrentUser.id(), code, req == null ? null : req.reason());
    }
}
