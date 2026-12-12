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
import org.junit.jupiter.api.Test;
import org.springframework.boot.test.web.server.LocalServerPort;

/** The whole customer journey through the public HTTP API, exactly as the web/mobile apps use it. */
@IntegrationTest
class BookingFlowIT {

    @LocalServerPort
    int port;

    @Test
    void searchHoldPayConfirmAndCancelWithFullRefund() throws Exception {
        ApiClient api = new ApiClient(port);
        LocalDate checkIn = LocalDate.now(ZoneId.of("Asia/Ho_Chi_Minh")).plusDays(30);
        LocalDate checkOut = checkIn.plusDays(2);
        String dates = "checkIn=" + checkIn + "&checkOut=" + checkOut;

        // 1. Accent-insensitive search with live prices
        var search = api.get("/api/v1/catalog/properties?q=da%20lat&" + dates, null);
        assertThat(search.status()).isEqualTo(200);
        List<Map<String, Object>> items = search.at("items");
        assertThat(items).extracting(i -> i.get("slug")).contains("terracotta-hotel-resort-da-lat");

        // 2. Property detail -> pick a room type
        var detail = api.get("/api/v1/catalog/properties/terracotta-hotel-resort-da-lat?" + dates, null);
        List<Map<String, Object>> rooms = detail.at("rooms");
        Map<String, Object> deluxe = rooms.stream().filter(r -> "Deluxe Hồ view".equals(r.get("name"))).findFirst().orElseThrow();
        assertThat(deluxe.get("available")).isEqualTo(true);

        // 3. Create booking (idempotent)
        String customer = api.login("customer@vivu.test", "Vivu@2026");
        String key = UUID.randomUUID().toString();
        Map<String, Object> body = Map.of("roomTypeId", deluxe.get("id"), "checkIn", checkIn.toString(),
                "checkOut", checkOut.toString(), "rooms", 1, "guests", 2,
                "guest", Map.of("fullName", "Nguyễn Minh Anh", "email", "customer@vivu.test", "phone", "0912345678"));
        var created = api.post("/api/v1/bookings", customer, body, "Idempotency-Key", key);
        assertThat(created.status()).as(created.raw().body()).isEqualTo(201);
        String code = created.at("code");
        assertThat((String) created.at("status")).isEqualTo("PENDING_PAYMENT");
        var retried = api.post("/api/v1/bookings", customer, body, "Idempotency-Key", key);
        assertThat((String) retried.at("code")).isEqualTo(code);

        // Open-redirect protection: the provider may only send customers back to our own apps.
        var evil = api.post("/api/v1/bookings/" + code + "/payments", customer,
                Map.of("method", "SANDBOX", "returnUrl", "https://evil.example/steal"));
        assertThat((String) evil.at("code")).isEqualTo("INVALID_RETURN_URL");
        var appDeepLink = api.post("/api/v1/bookings/" + code + "/payments", customer,
                Map.of("method", "SANDBOX", "returnUrl", "vivu://booking/result?code=" + code));
        assertThat(appDeepLink.status()).isEqualTo(200);

        // 4. Pay through the simulated gateway (hosted page -> signed callback -> redirect back)
        var session = api.post("/api/v1/bookings/" + code + "/payments", customer,
                Map.of("method", "SANDBOX", "returnUrl", "http://localhost:3000/booking/result"));
        assertThat(session.status()).as(session.raw().body()).isEqualTo(200);
        String paymentId = session.at("paymentId");
        var paid = api.postForm("/sandbox/checkout/" + paymentId + "?outcome=success");
        assertThat(paid.status()).isEqualTo(303);
        assertThat(paid.raw().headers().firstValue("Location")).hasValueSatisfying(l -> assertThat(l).contains("status=success"));

        // 5. Confirmation happens asynchronously via the PaymentSucceeded event
        assertThat(awaitStatus(api, customer, code, "CONFIRMED")).isTrue();

        // 6. The partner sees it in the Extranet; customers cannot call partner endpoints
        String partner = api.login("partner@vivu.test", "Vivu@2026");
        var partnerBookings = api.get("/api/v1/partner/bookings?q=" + code, partner);
        assertThat((List<?>) partnerBookings.at("items")).hasSize(1);
        assertThat(api.get("/api/v1/partner/bookings", customer).status()).isEqualTo(403);

        // 7. Cancel 30 days ahead -> inside the free-cancellation window -> full refund, rooms released
        var cancelled = api.post("/api/v1/bookings/" + code + "/cancel", customer, Map.of("reason", "Đổi kế hoạch"));
        assertThat((String) cancelled.at("status")).isEqualTo("CANCELLED");
        assertThat(((Number) cancelled.at("refundAmount")).longValue()).isEqualTo(((Number) cancelled.at("total")).longValue());
        var calendar = api.get("/api/v1/partner/room-types/" + deluxe.get("id") + "/calendar?from=" + checkIn + "&to=" + checkIn, partner);
        assertThat(calendar.raw().body()).contains("\"heldRooms\":0").contains("\"soldRooms\":0");
    }

    @Test
    void bookingsArePrivateToTheirOwner() {
        ApiClient api = new ApiClient(port);
        String partner = api.login("partner@vivu.test", "Vivu@2026");
        assertThat(api.get("/api/v1/bookings/VV-NOTYOU", partner).status()).isEqualTo(404);
        assertThat(api.get("/api/v1/bookings", null).status()).isEqualTo(401);
    }

    private static boolean awaitStatus(ApiClient api, String token, String code, String expected) throws InterruptedException {
        long deadline = System.nanoTime() + Duration.ofSeconds(15).toNanos();
        while (System.nanoTime() < deadline) {
            if (expected.equals(api.get("/api/v1/bookings/" + code, token).at("status"))) {
                return true;
            }
            Thread.sleep(200);
        }
        return false;
    }
}
