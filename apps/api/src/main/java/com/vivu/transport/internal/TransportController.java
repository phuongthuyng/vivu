package com.vivu.transport.internal;

import com.vivu.shared.error.ApiException;
import com.vivu.shared.security.CurrentUser;
import com.vivu.transport.TransportKind;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.Valid;
import java.time.LocalDate;
import java.util.List;
import java.util.UUID;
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
@RequestMapping("/api/v1/transport")
@Tag(name = "Bus & train")
class TransportController {

    private final TransportQueries queries;
    private final TransportOrderService orders;

    TransportController(TransportQueries queries, TransportOrderService orders) {
        this.queries = queries;
        this.orders = orders;
    }

    @GetMapping("/routes")
    @Operation(summary = "Origin/destination pairs that have trips")
    List<TransportQueries.Route> routes() {
        return queries.routes();
    }

    @GetMapping("/trips")
    @Operation(summary = "Trips on a route and date with seats left and lowest price")
    List<TransportQueries.TripSummary> search(@RequestParam TransportKind kind, @RequestParam String from,
                                              @RequestParam String to, @RequestParam LocalDate date) {
        return queries.search(kind, from, to, date);
    }

    @GetMapping("/trips/{id}")
    @Operation(summary = "Trip with its seat map (availability per seat)")
    TransportQueries.TripDetail trip(@PathVariable UUID id) {
        return queries.trip(id).orElseThrow(() -> ApiException.notFound("TRIP_NOT_FOUND", "Không tìm thấy chuyến"));
    }

    @PostMapping("/orders")
    @ResponseStatus(HttpStatus.CREATED)
    @Operation(summary = "Hold seats for 10 minutes and create a ticket order (Idempotency-Key required)")
    TransportDtos.TicketOrderResponse create(@RequestHeader("Idempotency-Key") String key,
                                       @Valid @RequestBody TransportDtos.CreateTicketOrderRequest req) {
        if (key.isBlank() || key.length() > 80) {
            throw ApiException.badRequest("INVALID_IDEMPOTENCY_KEY", "Idempotency-Key không hợp lệ");
        }
        return orders.create(CurrentUser.id(), key, req);
    }

    @GetMapping("/orders")
    List<TransportDtos.TicketOrderResponse> mine() {
        return orders.mine(CurrentUser.id());
    }

    @GetMapping("/orders/{code}")
    TransportDtos.TicketOrderResponse get(@PathVariable String code) {
        return orders.get(CurrentUser.id(), code);
    }

    @PostMapping("/orders/{code}/payments")
    TransportDtos.TicketPaymentSession pay(@PathVariable String code,
                                             @Valid @RequestBody TransportDtos.TicketPaymentRequest req,
                                             HttpServletRequest http) {
        var s = orders.startPayment(CurrentUser.id(), code, req, http.getRemoteAddr());
        return new TransportDtos.TicketPaymentSession(s.paymentId(), s.method(), s.redirectUrl());
    }

    @PostMapping("/orders/{code}/cancel")
    @Operation(summary = "Cancel: free before payment; 90% refund until 24h before departure")
    TransportDtos.TicketOrderResponse cancel(@PathVariable String code) {
        return orders.cancel(CurrentUser.id(), code);
    }
}
