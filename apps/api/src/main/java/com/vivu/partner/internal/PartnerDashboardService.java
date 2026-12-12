package com.vivu.partner.internal;

import com.vivu.booking.BookingQueries;
import com.vivu.catalog.CatalogApi;
import com.vivu.inventory.InventoryApi;
import com.vivu.shared.time.StayDates;
import java.time.Clock;
import java.time.LocalDate;
import java.util.List;
import java.util.UUID;
import org.springframework.stereotype.Service;

/** Numbers for the Extranet home screen (Figma E02 · Tổng quan), scoped to the partner's own properties. */
@Service
class PartnerDashboardService {

    private final CatalogApi catalog;
    private final InventoryApi inventory;
    private final BookingQueries bookings;
    private final Clock clock;

    PartnerDashboardService(CatalogApi catalog, InventoryApi inventory, BookingQueries bookings, Clock clock) {
        this.catalog = catalog;
        this.inventory = inventory;
        this.bookings = bookings;
        this.clock = clock;
    }

    PartnerDashboard forPartner(UUID partnerId) {
        List<CatalogApi.OwnedProperty> owned = catalog.findPropertiesOwnedBy(partnerId);
        List<UUID> propertyIds = owned.stream().map(CatalogApi.OwnedProperty::id).toList();
        List<UUID> roomTypeIds = owned.stream().flatMap(p -> p.roomTypes().stream()).map(CatalogApi.RoomTypeRef::id).toList();

        LocalDate today = LocalDate.now(clock.withZone(StayDates.VIETNAM));
        var last30 = bookings.stats(propertyIds, today.minusDays(29).atStartOfDay(StayDates.VIETNAM).toInstant(),
                today.plusDays(1).atStartOfDay(StayDates.VIETNAM).toInstant());
        var occupancy = inventory.occupancy(roomTypeIds, today, today.plusDays(30));
        var arrivals = bookings.arrivals(propertyIds, today, today.plusDays(7), 10);
        long arrivalsToday = arrivals.stream().filter(a -> a.checkIn().equals(today)).count();

        return new PartnerDashboard(owned.size(), last30, occupancy.percent(), arrivalsToday,
                bookings.dailyRevenue(propertyIds, today.minusDays(13), today), arrivals);
    }

    record PartnerDashboard(int properties, BookingQueries.Stats last30Days, int occupancyNext30DaysPercent,
                     long arrivalsToday, List<BookingQueries.DailyRevenue> daily,
                     List<BookingQueries.BookingSummary> upcomingArrivals) {
    }
}
