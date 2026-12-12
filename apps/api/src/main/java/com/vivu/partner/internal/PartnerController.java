package com.vivu.partner.internal;

import com.vivu.booking.BookingQueries;
import com.vivu.booking.BookingStatus;
import com.vivu.catalog.CatalogApi;
import com.vivu.inventory.InventoryApi;
import com.vivu.shared.error.ApiException;
import com.vivu.shared.security.CurrentUser;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotNull;
import java.time.LocalDate;
import java.time.temporal.ChronoUnit;
import java.util.List;
import java.util.UUID;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/v1/partner")
@Tag(name = "Partner Extranet")
class PartnerController {

    private final CatalogApi catalog;
    private final InventoryApi inventory;
    private final BookingQueries bookings;
    private final PartnerDashboardService dashboard;

    PartnerController(CatalogApi catalog, InventoryApi inventory, BookingQueries bookings,
                      PartnerDashboardService dashboard) {
        this.catalog = catalog;
        this.inventory = inventory;
        this.bookings = bookings;
        this.dashboard = dashboard;
    }

    @GetMapping("/dashboard")
    @Operation(summary = "KPIs, 14-day revenue and upcoming arrivals for the partner's properties")
    PartnerDashboardService.PartnerDashboard dashboard() {
        return dashboard.forPartner(CurrentUser.id());
    }

    @GetMapping("/properties")
    @Operation(summary = "Properties owned by the signed-in partner")
    List<CatalogApi.OwnedProperty> properties() {
        return catalog.findPropertiesOwnedBy(CurrentUser.id());
    }

    @GetMapping("/room-types/{roomTypeId}/calendar")
    @Operation(summary = "Rate & availability calendar (max 92 days)")
    List<InventoryApi.NightlyRate> calendar(@PathVariable UUID roomTypeId, @RequestParam LocalDate from,
                                            @RequestParam LocalDate to) {
        requireOwnership(roomTypeId);
        requireRange(from, to);
        return inventory.calendar(roomTypeId, from, to);
    }

    @PutMapping("/room-types/{roomTypeId}/calendar")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    @Operation(summary = "Bulk update price, allotment or stop-sell for a date range")
    void updateCalendar(@PathVariable UUID roomTypeId, @Valid @RequestBody RateUpdate req) {
        requireOwnership(roomTypeId);
        requireRange(req.from(), req.to());
        if (req.price() == null && req.totalRooms() == null && req.closed() == null) {
            throw ApiException.badRequest("NOTHING_TO_UPDATE", "Chọn ít nhất một thông tin cần cập nhật");
        }
        inventory.updateRates(roomTypeId, req.from(), req.to(), req.price(), req.totalRooms(), req.closed());
    }

    @GetMapping("/bookings")
    @Operation(summary = "Bookings for the partner's properties")
    BookingQueries.Page bookings(@RequestParam(required = false) BookingStatus status,
                                 @RequestParam(required = false) String q,
                                 @RequestParam(defaultValue = "0") int page,
                                 @RequestParam(defaultValue = "20") int size) {
        List<UUID> owned = catalog.findPropertiesOwnedBy(CurrentUser.id()).stream().map(CatalogApi.OwnedProperty::id).toList();
        return bookings.search(owned, status, q, Math.max(page, 0), Math.clamp(size, 1, 100));
    }

    record RateUpdate(@NotNull LocalDate from, @NotNull LocalDate to,
                      @Min(50_000) @Max(200_000_000) Long price,
                      @Min(0) @Max(2_000) Integer totalRooms,
                      Boolean closed) {
    }

    private void requireOwnership(UUID roomTypeId) {
        var room = catalog.findRoomType(roomTypeId).orElse(null);
        // 404 rather than 403: do not reveal that another partner's room type exists.
        if (room == null || !room.ownerId().equals(CurrentUser.id())) {
            throw ApiException.notFound("ROOM_TYPE_NOT_FOUND", "Không tìm thấy loại phòng");
        }
    }

    private static void requireRange(LocalDate from, LocalDate to) {
        if (from == null || to == null || to.isBefore(from) || ChronoUnit.DAYS.between(from, to) > 92) {
            throw ApiException.badRequest("INVALID_RANGE", "Khoảng ngày không hợp lệ (tối đa 92 ngày)");
        }
    }
}
