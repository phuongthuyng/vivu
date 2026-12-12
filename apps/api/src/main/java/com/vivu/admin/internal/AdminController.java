package com.vivu.admin.internal;

import com.vivu.booking.BookingQueries;
import com.vivu.booking.BookingStatus;
import com.vivu.shared.time.StayDates;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import java.time.Clock;
import java.time.LocalDate;
import java.util.List;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/v1/admin")
@Tag(name = "Admin")
class AdminController {

    private final BookingQueries bookings;
    private final Clock clock;

    AdminController(BookingQueries bookings, Clock clock) {
        this.bookings = bookings;
        this.clock = clock;
    }

    @GetMapping("/bookings")
    @Operation(summary = "All bookings across services, filterable by status, code or guest name")
    BookingQueries.Page bookings(@RequestParam(required = false) BookingStatus status,
                                 @RequestParam(required = false) String q,
                                 @RequestParam(defaultValue = "0") int page,
                                 @RequestParam(defaultValue = "20") int size) {
        return bookings.search(null, status, q, Math.max(page, 0), Math.clamp(size, 1, 100));
    }

    @GetMapping("/dashboard")
    @Operation(summary = "Platform KPIs (Figma A01 · Admin Dashboard): today, last 30 days and a 14-day series")
    AdminDashboard dashboard() {
        LocalDate today = LocalDate.now(clock.withZone(StayDates.VIETNAM));
        var startOfToday = today.atStartOfDay(StayDates.VIETNAM).toInstant();
        var startOfTomorrow = today.plusDays(1).atStartOfDay(StayDates.VIETNAM).toInstant();
        return new AdminDashboard(
                bookings.stats(null, startOfToday, startOfTomorrow),
                bookings.stats(null, today.minusDays(29).atStartOfDay(StayDates.VIETNAM).toInstant(), startOfTomorrow),
                bookings.dailyRevenue(null, today.minusDays(13), today));
    }

    record AdminDashboard(BookingQueries.Stats today, BookingQueries.Stats last30Days,
                     List<BookingQueries.DailyRevenue> daily) {
    }
}
