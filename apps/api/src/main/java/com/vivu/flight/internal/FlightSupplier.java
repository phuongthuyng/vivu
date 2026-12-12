package com.vivu.flight.internal;

import java.time.Instant;
import java.time.LocalDate;
import java.util.List;
import java.util.Optional;

/**
 * Port to an airline content provider (GDS / NDC aggregator). Shaped after real APIs: search returns priced offers,
 * offers must be re-priced before booking, booking creates a PNR with a ticketing time limit, and tickets are issued
 * only after payment.
 */
interface FlightSupplier {

    List<Offer> search(String origin, String destination, LocalDate date, int adults);

    /** Current price of an offer, or empty if it is sold out / no longer offered. */
    Optional<Offer> reprice(String offerId, int adults);

    Pnr hold(Offer offer, List<String> passengers);

    List<String> issueTickets(String pnr, int passengers);

    void cancel(String pnr);

    record Offer(String offerId, String airline, String airlineCode, String flightNumber, String origin,
                 String destination, Instant departsAt, Instant arrivesAt, int durationMinutes, String fareFamily,
                 String baggage, boolean refundable, boolean changeable, long pricePerAdult, int seatsLeft) {
    }

    record Pnr(String locator, Instant ticketingDeadline) {
    }

    /** Transient supplier problem (timeout, 5xx). Safe to retry. */
    class SupplierUnavailableException extends RuntimeException {
        SupplierUnavailableException(String message) {
            super(message);
        }
    }

    /** Ticketing rejected by the airline. Not retryable; the booking must be compensated. */
    class TicketingFailedException extends RuntimeException {
        TicketingFailedException(String message) {
            super(message);
        }
    }
}
