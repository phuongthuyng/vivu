package com.vivu;

import static org.assertj.core.api.Assertions.assertThat;

import com.vivu.support.ApiClient;
import com.vivu.support.IntegrationTest;
import java.util.List;
import java.util.Map;
import org.junit.jupiter.api.Test;
import org.springframework.boot.test.web.server.LocalServerPort;

/** Extranet and Admin APIs: role checks, ownership isolation and dashboard aggregates. */
@IntegrationTest
class BackofficeIT {

    @LocalServerPort
    int port;

    @Test
    void partnerDashboardCoversOnlyOwnProperties() {
        ApiClient api = new ApiClient(port);
        String partner = api.login("partner@vivu.test", "Vivu@2026");
        var dash = api.get("/api/v1/partner/dashboard", partner);
        assertThat(dash.status()).as(dash.raw().body()).isEqualTo(200);
        assertThat(((Number) dash.at("properties")).intValue()).isEqualTo(2);
        assertThat((List<?>) dash.at("daily")).hasSize(14);
        assertThat(((Number) dash.at("occupancyNext30DaysPercent")).intValue()).isBetween(0, 100);
    }

    @Test
    void partnerCannotSeeOrEditAnotherPartnersRoomType() {
        ApiClient api = new ApiClient(port);
        String partner = api.login("partner@vivu.test", "Vivu@2026");
        // Sunset Bay Phú Quốc belongs to another owner in the seed data.
        var foreign = api.get("/api/v1/catalog/properties/sunset-bay-phu-quoc", null);
        String foreignRoom = foreign.at("rooms.0.id");
        assertThat(api.get("/api/v1/partner/room-types/" + foreignRoom + "/calendar?from=2027-01-01&to=2027-01-07", partner).status())
                .isEqualTo(404);
        assertThat(api.put("/api/v1/partner/room-types/" + foreignRoom + "/calendar", partner,
                Map.of("from", "2027-01-01", "to", "2027-01-07", "price", 100_000)).status()).isEqualTo(404);
    }

    @Test
    void partnerUpdatesRatesForOwnRoomType() {
        ApiClient api = new ApiClient(port);
        String partner = api.login("partner@vivu.test", "Vivu@2026");
        var props = api.get("/api/v1/partner/properties", partner);
        assertThat(props.raw().body()).contains("Terracotta");
        String roomType = api.<String>get2(props, "0.roomTypes.0.id");
        var update = api.put("/api/v1/partner/room-types/" + roomType + "/calendar", partner,
                Map.of("from", "2027-02-10", "to", "2027-02-12", "price", 1_888_000, "closed", false));
        assertThat(update.status()).as(update.raw().body()).isEqualTo(204);
        var cal = api.get("/api/v1/partner/room-types/" + roomType + "/calendar?from=2027-02-10&to=2027-02-12", partner);
        assertThat(cal.raw().body()).contains("\"price\":1888000");

        var invalid = api.put("/api/v1/partner/room-types/" + roomType + "/calendar", partner,
                Map.of("from", "2027-02-10", "to", "2027-02-12", "price", 10));
        assertThat(invalid.status()).isEqualTo(400);
    }

    @Test
    void adminDashboardRequiresAdminRole() {
        ApiClient api = new ApiClient(port);
        assertThat(api.get("/api/v1/admin/dashboard", api.login("partner@vivu.test", "Vivu@2026")).status()).isEqualTo(403);
        var dash = api.get("/api/v1/admin/dashboard", api.login("admin@vivu.test", "Vivu@2026"));
        assertThat(dash.status()).isEqualTo(200);
        assertThat((List<?>) dash.at("daily")).hasSize(14);
        assertThat((Object) dash.at("last30Days.grossRevenue")).isNotNull();
    }
}
