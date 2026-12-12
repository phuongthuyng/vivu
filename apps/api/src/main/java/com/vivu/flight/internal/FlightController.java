package com.vivu.flight.internal;

import com.vivu.shared.error.ApiException;
import com.vivu.shared.security.CurrentUser;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.Valid;
import java.time.LocalDate;
import java.util.List;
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
@RequestMapping("/api/v1/flights")
@Tag(name = "Flights")
class FlightController {

    private final FlightService flights;

    FlightController(FlightService flights) {
        this.flights = flights;
    }

    @GetMapping("/airports")
    List<FlightDtos.AirportResponse> airports() {
        return Airports.ALL.stream().map(a -> new FlightDtos.AirportResponse(a.code(), a.city(), a.name())).toList();
    }

    @GetMapping("/search")
    @Operation(summary = "One-way offers for a date (supplier latency and transient errors are retried)")
    List<FlightSupplier.Offer> search(@RequestParam String from, @RequestParam String to, @RequestParam LocalDate date,
                                      @RequestParam(defaultValue = "1") int adults) {
        return flights.search(from, to, date, adults);
    }

    @PostMapping("/orders")
    @ResponseStatus(HttpStatus.CREATED)
    @Operation(summary = "Re-price, hold a PNR and create an order awaiting payment",
            description = "409 FARE_CHANGED (with newPricePerAdult) when the airline changed the price since search.")
    FlightDtos.FlightOrderResponse create(@RequestHeader("Idempotency-Key") String key,
                                    @Valid @RequestBody FlightDtos.CreateFlightOrderRequest req) {
        if (key.isBlank() || key.length() > 80) {
            throw ApiException.badRequest("INVALID_IDEMPOTENCY_KEY", "Idempotency-Key không hợp lệ");
        }
        return flights.create(CurrentUser.id(), key, req);
    }

    @GetMapping("/orders")
    List<FlightDtos.FlightOrderResponse> mine() {
        return flights.mine(CurrentUser.id());
    }

    @GetMapping("/orders/{code}")
    FlightDtos.FlightOrderResponse get(@PathVariable String code) {
        return flights.get(CurrentUser.id(), code);
    }

    @PostMapping("/orders/{code}/payments")
    FlightDtos.FlightPaymentSession pay(@PathVariable String code, @Valid @RequestBody FlightDtos.FlightPaymentRequest req,
                                          HttpServletRequest http) {
        var s = flights.startPayment(CurrentUser.id(), code, req, http.getRemoteAddr());
        return new FlightDtos.FlightPaymentSession(s.paymentId(), s.method(), s.redirectUrl());
    }

    @PostMapping("/orders/{code}/cancel")
    @Operation(summary = "Cancel: SAVER non-refundable, FLEX minus 300.000đ/pax, BUSINESS full refund; until 3h before departure")
    FlightDtos.FlightOrderResponse cancel(@PathVariable String code) {
        return flights.cancel(CurrentUser.id(), code);
    }
}
