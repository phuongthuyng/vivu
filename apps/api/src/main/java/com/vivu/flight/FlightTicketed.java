package com.vivu.flight;

import java.time.Instant;
import java.util.List;
import java.util.UUID;

public record FlightTicketed(UUID orderId, String code, String pnr, String contactEmail, List<String> passengers,
                             List<String> ticketNumbers, String airline, String flightNumber, String origin,
                             String destination, Instant departsAt, long total) {
}
