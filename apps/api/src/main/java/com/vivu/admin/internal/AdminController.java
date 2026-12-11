package com.vivu.admin.internal;

import com.vivu.booking.BookingQueries;
import com.vivu.booking.BookingStatus;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/v1/admin")
@Tag(name = "Admin")
class AdminController {

    private final BookingQueries bookings;

    AdminController(BookingQueries bookings) {
        this.bookings = bookings;
    }

    @GetMapping("/bookings")
    @Operation(summary = "All bookings across services, filterable by status, code or guest name")
    BookingQueries.Page bookings(@RequestParam(required = false) BookingStatus status,
                                 @RequestParam(required = false) String q,
                                 @RequestParam(defaultValue = "0") int page,
                                 @RequestParam(defaultValue = "20") int size) {
        return bookings.search(null, status, q, Math.max(page, 0), Math.clamp(size, 1, 100));
    }
}
