package com.vivu;

import static org.assertj.core.api.Assertions.assertThat;

import com.vivu.support.ApiClient;
import com.vivu.support.IntegrationTest;
import java.time.LocalDate;
import java.time.ZoneId;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import org.junit.jupiter.api.Test;
import org.springframework.boot.test.web.server.LocalServerPort;

/** Vouchers (quote, atomic redemption, once per customer, give-back), favorites and search filters. */
@IntegrationTest
class PromotionAndFavoritesIT {

    @LocalServerPort
    int port;

    private String newCustomer(ApiClient api) {
        var reg = api.post("/api/v1/auth/register", null, Map.of("email", "it-" + UUID.randomUUID() + "@vivu.test",
                "password", "Matkhau123", "fullName", "Khách Thử Nghiệm"));
        return reg.at("accessToken");
    }

    private Map<String, Object> bookingBody(String roomTypeId, LocalDate in, String voucher) {
        var body = new java.util.HashMap<String, Object>(Map.of("roomTypeId", roomTypeId, "checkIn", in.toString(),
                "checkOut", in.plusDays(2).toString(), "rooms", 1, "guests", 2,
                "guest", Map.of("fullName", "Khách Thử Nghiệm", "email", "kh@vivu.test", "phone", "0912345678")));
        if (voucher != null) body.put("voucherCode", voucher);
        return body;
    }

    private String roomType(ApiClient api, String slug, String name) {
        List<Map<String, Object>> rooms = api.get("/api/v1/catalog/properties/" + slug, null).at("rooms");
        return (String) rooms.stream().filter(r -> name.equals(r.get("name"))).findFirst().orElseThrow().get("id");
    }

    @Test
    void voucherIsQuotedRedeemedOncePerCustomerAndGivenBackOnCancel() {
        ApiClient api = new ApiClient(port);
        String token = newCustomer(api);
        List<Map<String, Object>> list = api.get("/api/v1/vouchers", null).at("root");
        assertThat(list).extracting(v -> v.get("code")).contains("VIVU50").doesNotContain("HETHAN");

        assertThat(((Number) api.get("/api/v1/vouchers/quote?code=vivu50&amount=2000000", token).at("discount")).longValue())
                .isEqualTo(500_000); // 50% capped at 500k
        assertThat((String) api.get("/api/v1/vouchers/quote?code=VIVU50&amount=500000", token).at("code")).isEqualTo("VOUCHER_MIN_ORDER");
        assertThat((String) api.get("/api/v1/vouchers/quote?code=HETHAN&amount=2000000", token).at("code")).isEqualTo("VOUCHER_EXPIRED");
        assertThat(api.get("/api/v1/vouchers/quote?code=KHONGCO&amount=2000000", token).status()).isEqualTo(404);

        LocalDate in = LocalDate.now(ZoneId.of("Asia/Ho_Chi_Minh")).plusDays(40);
        String rt = roomType(api, "terracotta-hotel-resort-da-lat", "Family Suite");
        var first = api.post("/api/v1/bookings", token, bookingBody(rt, in, "VIVU50"), "Idempotency-Key", UUID.randomUUID().toString());
        assertThat(first.status()).as(first.raw().body()).isEqualTo(201);
        long subtotal = ((Number) first.at("subtotal")).longValue();
        long discount = ((Number) first.at("discount")).longValue();
        assertThat(discount).isEqualTo(Math.min(subtotal / 2, 500_000));
        assertThat(((Number) first.at("total")).longValue()).isEqualTo(Math.round((subtotal - discount) * 1.1));

        // Same customer, same code: refused, and the whole booking (including its room hold) is rolled back.
        var second = api.post("/api/v1/bookings", token, bookingBody(rt, in.plusDays(5), "VIVU50"), "Idempotency-Key", UUID.randomUUID().toString());
        assertThat((String) second.at("code")).isEqualTo("VOUCHER_ALREADY_USED");
        assertThat(api.get("/api/v1/bookings", token).<List<?>>at("items")).hasSize(1);

        // Cancelling the unpaid booking gives the voucher back.
        api.post("/api/v1/bookings/" + first.at("code") + "/cancel", token, null);
        assertThat(api.get("/api/v1/vouchers/quote?code=VIVU50&amount=2000000", token).status()).isEqualTo(200);
    }

    @Test
    void favoritesCanBeSavedListedAndRemoved() {
        ApiClient api = new ApiClient(port);
        String token = newCustomer(api);
        String propertyId = api.get("/api/v1/catalog/properties/sunset-bay-phu-quoc", null).at("id");

        assertThat(api.put("/api/v1/favorites/" + propertyId, token, Map.of()).status()).isEqualTo(204);
        assertThat(api.put("/api/v1/favorites/" + propertyId, token, Map.of()).status()).isEqualTo(204); // idempotent
        List<Map<String, Object>> saved = api.get("/api/v1/favorites", token).at("root");
        assertThat(saved).extracting(f -> f.get("slug")).containsExactly("sunset-bay-phu-quoc");

        assertThat(api.delete("/api/v1/favorites/" + propertyId, token).status()).isEqualTo(204);
        assertThat(api.get("/api/v1/favorites/ids", token).<List<?>>at("root")).isEmpty();
        assertThat(api.put("/api/v1/favorites/" + UUID.randomUUID(), token, Map.of()).status()).isEqualTo(404);
        assertThat(api.get("/api/v1/favorites", null).status()).isEqualTo(401);
    }

    @Test
    void searchFiltersNarrowResults() {
        ApiClient api = new ApiClient(port);
        LocalDate in = LocalDate.now(ZoneId.of("Asia/Ho_Chi_Minh")).plusDays(25);
        String base = "/api/v1/catalog/properties?checkIn=" + in + "&checkOut=" + in.plusDays(1);
        List<Map<String, Object>> fiveStar = api.get(base + "&minStars=5", null).at("items");
        assertThat(fiveStar).isNotEmpty().allMatch(p -> ((Number) p.get("starRating")).intValue() >= 5);
        List<Map<String, Object>> withPool = api.get(base + "&amenities=POOL", null).at("items");
        assertThat(withPool).isNotEmpty().allMatch(p -> "RESORT".equals(p.get("propertyType")));
        List<Map<String, Object>> cheap = api.get(base + "&maxPrice=800000", null).at("items");
        assertThat(cheap).allMatch(p -> ((Number) p.get("nightlyPriceFrom")).longValue() <= 800_000);
        assertThat(api.get(base + "&maxPrice=1000", null).<List<?>>at("items")).isEmpty();
    }
}
