package com.vivu;

import static org.assertj.core.api.Assertions.assertThat;

import com.vivu.support.ApiClient;
import com.vivu.support.IntegrationTest;
import java.time.Duration;
import java.time.LocalDate;
import java.time.ZoneId;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import java.util.concurrent.CountDownLatch;
import java.util.concurrent.Executors;
import java.util.concurrent.atomic.AtomicInteger;
import org.junit.jupiter.api.Test;
import org.springframework.boot.test.web.server.LocalServerPort;

/** Bus/train: search, seat map, seat-level races, payment and cancellation with the 90% refund rule. */
@IntegrationTest
class TransportIT {

    @LocalServerPort
    int port;

    private String firstTrip(ApiClient api, String kind, String from, String to, int daysAhead) {
        String date = LocalDate.now(ZoneId.of("Asia/Ho_Chi_Minh")).plusDays(daysAhead).toString();
        var res = api.get("/api/v1/transport/trips?kind=" + kind + "&from=" + from + "&to=" + to + "&date=" + date, null);
        assertThat(res.status()).as(res.raw().body()).isEqualTo(200);
        List<Map<String, Object>> trips = res.at("root");
        assertThat(trips).isNotEmpty();
        return (String) trips.getFirst().get("id");
    }

    @Test
    void onlyOneCustomerGetsAContestedSeat() throws Exception {
        ApiClient api = new ApiClient(port);
        String token = api.login("customer@vivu.test", "Vivu@2026");
        String trip = firstTrip(api, "BUS", "ho-chi-minh", "da-lat", 5);
        Map<String, Object> body = Map.of("tripId", trip, "seats", List.of("A05"), "passengerName", "Khách Test",
                "passengerPhone", "0912345678", "passengerEmail", "customer@vivu.test");

        int racers = 30;
        AtomicInteger won = new AtomicInteger();
        AtomicInteger lost = new AtomicInteger();
        CountDownLatch start = new CountDownLatch(1);
        try (var pool = Executors.newVirtualThreadPerTaskExecutor()) {
            for (int i = 0; i < racers; i++) {
                pool.submit(() -> {
                    start.await();
                    var r = api.post("/api/v1/transport/orders", token, body, "Idempotency-Key", UUID.randomUUID().toString());
                    if (r.status() == 201) won.incrementAndGet();
                    else if ("SEAT_UNAVAILABLE".equals(r.at("code"))) lost.incrementAndGet();
                    return null;
                });
            }
            start.countDown();
        }
        assertThat(won.get()).isEqualTo(1);
        assertThat(lost.get()).isEqualTo(racers - 1);
    }

    @Test
    void bookPayAndCancelATrainTicket() throws Exception {
        ApiClient api = new ApiClient(port);
        String token = api.login("customer@vivu.test", "Vivu@2026");
        String trip = firstTrip(api, "TRAIN", "ho-chi-minh", "nha-trang", 7);
        var detail = api.get("/api/v1/transport/trips/" + trip, null);
        List<Map<String, Object>> seats = detail.at("seats");
        List<String> chosen = seats.stream().filter(s -> Boolean.TRUE.equals(s.get("available")))
                .filter(s -> "Toa 3".equals(s.get("section"))).limit(2).map(s -> (String) s.get("seatNo")).toList();

        var order = api.post("/api/v1/transport/orders", token, Map.of("tripId", trip, "seats", chosen,
                "passengerName", "Nguyễn Minh Anh", "passengerPhone", "0912345678", "passengerEmail", "customer@vivu.test"),
                "Idempotency-Key", UUID.randomUUID().toString());
        assertThat(order.status()).as(order.raw().body()).isEqualTo(201);
        String code = order.at("code");
        assertThat(code).startsWith("VT-");
        long total = ((Number) order.at("total")).longValue();

        var session = api.post("/api/v1/transport/orders/" + code + "/payments", token,
                Map.of("method", "SANDBOX", "returnUrl", "http://localhost:3000/tickets/result"));
        api.postForm("/sandbox/checkout/" + session.at("paymentId") + "?outcome=success");
        assertThat(await(api, token, "/api/v1/transport/orders/" + code, "CONFIRMED")).isTrue();

        var map = api.get("/api/v1/transport/trips/" + trip, null);
        List<Map<String, Object>> after = map.at("seats");
        assertThat(after).filteredOn(s -> chosen.contains(s.get("seatNo"))).allMatch(s -> Boolean.FALSE.equals(s.get("available")));

        var cancelled = api.post("/api/v1/transport/orders/" + code + "/cancel", token, null);
        assertThat((String) cancelled.at("status")).isEqualTo("CANCELLED");
        assertThat(((Number) cancelled.at("refundAmount")).longValue()).isEqualTo(total * 9 / 10 / 1000 * 1000);
        List<Map<String, Object>> released = api.get("/api/v1/transport/trips/" + trip, null).at("seats");
        assertThat(released).filteredOn(s -> chosen.contains(s.get("seatNo"))).allMatch(s -> Boolean.TRUE.equals(s.get("available")));
    }

    @Test
    void rejectsSeatsFromAnotherTrip() {
        ApiClient api = new ApiClient(port);
        String token = api.login("customer@vivu.test", "Vivu@2026");
        String trip = firstTrip(api, "BUS", "ho-chi-minh", "da-lat", 6);
        var r = api.post("/api/v1/transport/orders", token, Map.of("tripId", trip, "seats", List.of("Z99"),
                "passengerName", "A", "passengerPhone", "0912345678", "passengerEmail", "a@vivu.test"),
                "Idempotency-Key", UUID.randomUUID().toString());
        assertThat((String) r.at("code")).isEqualTo("UNKNOWN_SEAT");
    }

    static boolean await(ApiClient api, String token, String path, String status) throws InterruptedException {
        long deadline = System.nanoTime() + Duration.ofSeconds(15).toNanos();
        while (System.nanoTime() < deadline) {
            if (status.equals(api.get(path, token).at("status"))) return true;
            Thread.sleep(200);
        }
        return false;
    }
}
