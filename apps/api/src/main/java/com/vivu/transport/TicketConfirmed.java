package com.vivu.transport;

import java.time.Instant;
import java.util.List;
import java.util.UUID;

public record TicketConfirmed(UUID orderId, String code, TransportKind kind, String passengerName, String passengerEmail,
                              String operatorName, String tripCode, String route, Instant departsAt, List<String> seats,
                              long total) {
}
