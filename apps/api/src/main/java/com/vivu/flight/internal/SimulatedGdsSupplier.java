package com.vivu.flight.internal;

import java.nio.charset.StandardCharsets;
import java.security.SecureRandom;
import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.time.LocalDate;
import java.time.LocalTime;
import java.time.temporal.ChronoUnit;
import java.util.ArrayList;
import java.util.Base64;
import java.util.Comparator;
import java.util.List;
import java.util.Objects;
import java.util.Optional;
import java.util.Random;
import java.util.concurrent.ThreadLocalRandom;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;

/**
 * A GDS that behaves like a real one without contracts or money:
 * deterministic schedules per route/day (same search, same flights), realistic prices (distance, time of day,
 * booking window, fare family), network latency, transient failures, fare changes between search and booking,
 * PNR locators with ticketing time limits, and occasional ticketing rejections.
 * Airlines are fictional. Failure/drift rates come from {@code vivu.flight.simulator.*}.
 */
@Component
class SimulatedGdsSupplier implements FlightSupplier {

    private static final Logger log = LoggerFactory.getLogger(SimulatedGdsSupplier.class);
    private static final SecureRandom RANDOM = new SecureRandom();
    private static final char[] LOCATOR = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789".toCharArray();

    private record Airline(String code, String name, double priceFactor, boolean hasBusiness) {
    }

    private static final List<Airline> AIRLINES = List.of(
            new Airline("SL", "SkyLotus", 1.15, true),
            new Airline("MK", "Mekong Air", 0.85, false),
            new Airline("SV", "Sen Vàng Airlines", 1.0, true));

    private final Clock clock;
    private final int maxLatencyMs;
    private volatile double searchFailureRate;
    private volatile double fareChangeRate;
    private volatile double ticketingFailureRate;
    private final java.util.concurrent.atomic.AtomicInteger forcedSearchFailures = new java.util.concurrent.atomic.AtomicInteger();

    SimulatedGdsSupplier(Clock clock,
                         @Value("${vivu.flight.simulator.max-latency-ms:250}") int maxLatencyMs,
                         @Value("${vivu.flight.simulator.search-failure-rate:0.1}") double searchFailureRate,
                         @Value("${vivu.flight.simulator.fare-change-rate:0.1}") double fareChangeRate,
                         @Value("${vivu.flight.simulator.ticketing-failure-rate:0.02}") double ticketingFailureRate) {
        this.clock = clock;
        this.maxLatencyMs = maxLatencyMs;
        this.searchFailureRate = searchFailureRate;
        this.fareChangeRate = fareChangeRate;
        this.ticketingFailureRate = ticketingFailureRate;
    }

    @Override
    public List<Offer> search(String origin, String destination, LocalDate date, int adults) {
        network();
        if (forcedSearchFailures.getAndUpdate(n -> Math.max(0, n - 1)) > 0 || chance(searchFailureRate)) {
            throw new SupplierUnavailableException("GDS timeout (simulated)");
        }
        return schedule(origin, destination, date).stream()
                .filter(o -> o.departsAt().isAfter(clock.instant().plus(Duration.ofHours(2))))
                .filter(o -> o.seatsLeft() >= adults)
                .sorted(Comparator.comparing(Offer::departsAt).thenComparing(Offer::pricePerAdult))
                .toList();
    }

    @Override
    public Optional<Offer> reprice(String offerId, int adults) {
        network();
        String[] p = decode(offerId);
        if (p == null) {
            return Optional.empty();
        }
        Optional<Offer> current = schedule(p[0], p[1], LocalDate.parse(p[2])).stream()
                .filter(o -> o.flightNumber().equals(p[3]) && o.fareFamily().equals(p[4]))
                .filter(o -> o.seatsLeft() >= adults)
                .findFirst();
        if (current.isPresent() && chance(fareChangeRate)) {
            Offer o = current.get();
            long raised = Math.round(o.pricePerAdult() * 1.08 / 1000) * 1000;
            log.info("Simulated fare change for {} {}: {} -> {}", o.flightNumber(), o.fareFamily(), o.pricePerAdult(), raised);
            return Optional.of(new Offer(o.offerId(), o.airline(), o.airlineCode(), o.flightNumber(), o.origin(),
                    o.destination(), o.departsAt(), o.arrivesAt(), o.durationMinutes(), o.fareFamily(), o.baggage(),
                    o.refundable(), o.changeable(), raised, o.seatsLeft()));
        }
        return current;
    }

    @Override
    public Pnr hold(Offer offer, List<String> passengers) {
        network();
        StringBuilder locator = new StringBuilder();
        for (int i = 0; i < 6; i++) {
            locator.append(LOCATOR[RANDOM.nextInt(LOCATOR.length)]);
        }
        Instant deadline = clock.instant().plus(Duration.ofMinutes(30));
        return new Pnr(locator.toString(), deadline);
    }

    @Override
    public List<String> issueTickets(String pnr, int passengers) {
        network();
        if (chance(ticketingFailureRate)) {
            throw new TicketingFailedException("Airline rejected ticketing for " + pnr + " (simulated)");
        }
        List<String> tickets = new ArrayList<>();
        for (int i = 0; i < passengers; i++) {
            tickets.add("738-" + (2_000_000_000L + Math.floorMod(RANDOM.nextLong(), 7_999_999_999L)));
        }
        return tickets;
    }

    @Override
    public void cancel(String pnr) {
        network();
        log.debug("PNR {} cancelled at supplier", pnr);
    }

    // ---- simulation controls (package-private; used by tests) ----
    void setSearchFailureRate(double rate) { this.searchFailureRate = rate; }
    void setFareChangeRate(double rate) { this.fareChangeRate = rate; }
    void setTicketingFailureRate(double rate) { this.ticketingFailureRate = rate; }
    /** The next {@code n} searches fail with a transient error (deterministic retry tests). */
    void failNextSearches(int n) { forcedSearchFailures.set(n); }

    /** Same route + date always yields the same flights, like a real timetable. */
    private List<Offer> schedule(String origin, String destination, LocalDate date) {
        var from = Airports.find(origin).orElse(null);
        var to = Airports.find(destination).orElse(null);
        if (from == null || to == null || from.equals(to)) {
            return List.of();
        }
        int minutes = Airports.durationMinutes(from, to);
        long daysAhead = Math.max(0, ChronoUnit.DAYS.between(LocalDate.now(clock.withZone(com.vivu.shared.time.StayDates.VIETNAM)), date));
        double windowFactor = daysAhead < 3 ? 1.45 : daysAhead < 14 ? 1.15 : 1.0;
        List<Offer> offers = new ArrayList<>();
        for (Airline airline : AIRLINES) {
            Random r = new Random(Objects.hash(origin, destination, date, airline.code()));
            int flights = 2 + r.nextInt(2);
            for (int i = 0; i < flights; i++) {
                LocalTime dep = LocalTime.of(6 + r.nextInt(16), r.nextInt(12) * 5);
                double timeFactor = dep.getHour() < 9 || dep.getHour() >= 20 ? 0.9 : 1.08;
                long base = Math.round((550_000 + minutes * 7_500) * airline.priceFactor() * windowFactor * timeFactor / 1000) * 1000;
                String number = airline.code() + " " + (100 + r.nextInt(800));
                Instant departs = date.atTime(dep).atZone(com.vivu.shared.time.StayDates.VIETNAM).toInstant();
                Instant arrives = departs.plus(Duration.ofMinutes(minutes));
                int seats = 1 + r.nextInt(9);
                offers.add(offer(origin, destination, date, airline, number, departs, arrives, minutes, "SAVER", "7kg xách tay",
                        false, false, base, seats));
                offers.add(offer(origin, destination, date, airline, number, departs, arrives, minutes, "FLEX", "7kg + 23kg ký gửi",
                        true, true, Math.round(base * 1.35 / 1000) * 1000, Math.max(1, seats - 1)));
                if (airline.hasBusiness()) {
                    offers.add(offer(origin, destination, date, airline, number, departs, arrives, minutes, "BUSINESS", "18kg + 2×32kg",
                            true, true, Math.round(base * 2.6 / 1000) * 1000, 1 + r.nextInt(4)));
                }
            }
        }
        return offers;
    }

    private static Offer offer(String origin, String destination, LocalDate date, Airline airline, String number,
                               Instant departs, Instant arrives, int minutes, String fare, String baggage,
                               boolean refundable, boolean changeable, long price, int seats) {
        String id = Base64.getUrlEncoder().withoutPadding().encodeToString(
                String.join("|", origin, destination, date.toString(), number, fare).getBytes(StandardCharsets.UTF_8));
        return new Offer(id, airline.name(), airline.code(), number, origin, destination, departs, arrives, minutes, fare,
                baggage, refundable, changeable, price, seats);
    }

    private static String[] decode(String offerId) {
        try {
            String[] parts = new String(Base64.getUrlDecoder().decode(offerId), StandardCharsets.UTF_8).split("\\|");
            return parts.length == 5 ? parts : null;
        } catch (IllegalArgumentException e) {
            return null;
        }
    }

    private void network() {
        if (maxLatencyMs <= 0) {
            return;
        }
        try {
            Thread.sleep(ThreadLocalRandom.current().nextInt(20, maxLatencyMs + 1));
        } catch (InterruptedException e) {
            Thread.currentThread().interrupt();
        }
    }

    private static boolean chance(double rate) {
        return rate > 0 && ThreadLocalRandom.current().nextDouble() < rate;
    }
}
