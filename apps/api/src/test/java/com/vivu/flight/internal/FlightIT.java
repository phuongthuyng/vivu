package com.vivu.flight.internal;

import static org.assertj.core.api.Assertions.assertThat;

import com.vivu.support.ApiClient;
import com.vivu.support.IntegrationTest;
import java.time.Duration;
import java.time.LocalDate;
import java.time.ZoneId;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.web.server.LocalServerPort;

/**
 * The flight saga against the simulated GDS, with failure modes switched on deterministically:
 * transient search errors (retried), fare changes (409), ticketing failure (compensation + full refund).
 */
@IntegrationTest
class FlightIT {

    @LocalServerPort
    int port;

    @Autowired
    SimulatedGdsSupplier gds;

    @AfterEach
    void reset() {
        gds.failNextSearches(0);
        gds.setFareChangeRate(0);
        gds.setTicketingFailureRate(0);
    }

    private final String date = LocalDate.now(ZoneId.of("Asia/Ho_Chi_Minh")).plusDays(20).toString();

    private Map<String, Object> offer(ApiClient api, String fare) {
        var res = api.get("/api/v1/flights/search?from=SGN&to=HAN&date=" + date + "&adults=1", null);
        assertThat(res.status()).as(res.raw().body()).isEqualTo(200);
        List<Map<String, Object>> offers = res.at("root");
        return offers.stream().filter(o -> fare.equals(o.get("fareFamily"))).findFirst().orElseThrow();
    }

    private ApiClient.Response order(ApiClient api, String token, Map<String, Object> offer, long expected) {
        return api.post("/api/v1/flights/orders", token, Map.of("offerId", offer.get("offerId"), "expectedPricePerAdult", expected,
                        "passengers", List.of("NGUYEN MINH ANH"), "contactEmail", "customer@vivu.test", "contactPhone", "0912345678"),
                "Idempotency-Key", UUID.randomUUID().toString());
    }

    @Test
    void transientSupplierErrorsAreRetried() {
        ApiClient api = new ApiClient(port);
        gds.failNextSearches(2);
        assertThat(offer(api, "SAVER")).containsKey("offerId");
    }

    @Test
    void persistentSupplierOutageIsReportedAs503() {
        ApiClient api = new ApiClient(port);
        gds.failNextSearches(10);
        var res = api.get("/api/v1/flights/search?from=SGN&to=HAN&date=" + date + "&adults=1", null);
        assertThat(res.status()).isEqualTo(503);
        assertThat((String) res.at("code")).isEqualTo("SUPPLIER_UNAVAILABLE");
    }

    @Test
    void fareChangeIsSurfacedWithTheNewPrice() {
        ApiClient api = new ApiClient(port);
        String token = api.login("customer@vivu.test", "Vivu@2026");
        var offer = offer(api, "FLEX");
        long price = ((Number) offer.get("pricePerAdult")).longValue();
        gds.setFareChangeRate(1.0);
        var res = order(api, token, offer, price);
        assertThat(res.status()).isEqualTo(409);
        assertThat((String) res.at("code")).isEqualTo("FARE_CHANGED");
        assertThat(((Number) res.at("newPricePerAdult")).longValue()).isGreaterThan(price);
    }

    @Test
    void paidOrderIsTicketedAndSaverFaresAreNonRefundable() throws Exception {
        ApiClient api = new ApiClient(port);
        String token = api.login("customer@vivu.test", "Vivu@2026");
        var offer = offer(api, "SAVER");
        var created = order(api, token, offer, ((Number) offer.get("pricePerAdult")).longValue());
        assertThat(created.status()).as(created.raw().body()).isEqualTo(201);
        String code = created.at("code");
        assertThat((String) created.at("pnr")).hasSize(6);

        pay(api, token, code);
        assertThat(await(api, token, code, "TICKETED")).isTrue();
        assertThat(api.get("/api/v1/flights/orders/" + code, token).<List<String>>at("ticketNumbers")).hasSize(1);

        var cancel = api.post("/api/v1/flights/orders/" + code + "/cancel", token, null);
        assertThat((String) cancel.at("code")).isEqualTo("NON_REFUNDABLE_FARE");
    }

    @Test
    void ticketingFailureCancelsThePnrAndRefundsInFull() throws Exception {
        ApiClient api = new ApiClient(port);
        String token = api.login("customer@vivu.test", "Vivu@2026");
        var offer = offer(api, "FLEX");
        var created = order(api, token, offer, ((Number) offer.get("pricePerAdult")).longValue());
        String code = created.at("code");
        long total = ((Number) created.at("total")).longValue();

        gds.setTicketingFailureRate(1.0);
        pay(api, token, code);
        assertThat(await(api, token, code, "TICKETING_FAILED")).isTrue();
        var o = api.get("/api/v1/flights/orders/" + code, token);
        assertThat(((Number) o.at("refundAmount")).longValue()).isEqualTo(total);
    }

    private void pay(ApiClient api, String token, String code) {
        var session = api.post("/api/v1/flights/orders/" + code + "/payments", token,
                Map.of("method", "SANDBOX", "returnUrl", "http://localhost:3000/flights/result"));
        assertThat(session.status()).as(session.raw().body()).isEqualTo(200);
        api.postForm("/sandbox/checkout/" + session.at("paymentId") + "?outcome=success");
    }

    private static boolean await(ApiClient api, String token, String code, String status) throws InterruptedException {
        long deadline = System.nanoTime() + Duration.ofSeconds(15).toNanos();
        while (System.nanoTime() < deadline) {
            if (status.equals(api.get("/api/v1/flights/orders/" + code, token).at("status"))) return true;
            Thread.sleep(200);
        }
        return false;
    }
}
