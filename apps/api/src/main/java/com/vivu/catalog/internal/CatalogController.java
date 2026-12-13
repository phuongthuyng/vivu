package com.vivu.catalog.internal;

import com.vivu.shared.error.ApiException;
import com.vivu.shared.time.StayDates;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import java.time.Clock;
import java.time.LocalDate;
import java.util.List;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/v1/catalog")
@Tag(name = "Catalog")
class CatalogController {

    private final CatalogService catalog;
    private final Clock clock;

    CatalogController(CatalogService catalog, Clock clock) {
        this.catalog = catalog;
        this.clock = clock;
    }

    @GetMapping("/cities")
    @Operation(summary = "Destinations")
    List<CatalogDtos.CityResponse> cities() {
        return catalog.cities();
    }

    @GetMapping("/properties")
    @Operation(summary = "Search properties; with dates, only available ones are returned with live prices")
    CatalogDtos.SearchResponse search(@RequestParam(required = false) String city,
                                      @RequestParam(required = false) String q,
                                      @RequestParam(required = false) LocalDate checkIn,
                                      @RequestParam(required = false) LocalDate checkOut,
                                      @RequestParam(defaultValue = "2") int guests,
                                      @RequestParam(defaultValue = "1") int rooms,
                                      @RequestParam(defaultValue = "RECOMMENDED") CatalogService.Sort sort,
                                      @RequestParam(defaultValue = "0") int page,
                                      @RequestParam(defaultValue = "20") int size,
                                      @RequestParam(required = false) Long minPrice,
                                      @RequestParam(required = false) Long maxPrice,
                                      @RequestParam(required = false) Integer minStars,
                                      @RequestParam(required = false) java.util.Set<String> amenities,
                                      @RequestParam(required = false) java.util.Set<String> types) {
        validateParty(guests, rooms);
        if (page < 0 || size < 1 || size > 50) {
            throw ApiException.badRequest("INVALID_PAGE", "Tham số phân trang không hợp lệ");
        }
        var filters = new CatalogService.Filters(minPrice, maxPrice, minStars,
                amenities == null ? java.util.Set.of() : amenities, types == null ? java.util.Set.of() : types);
        return catalog.search(city, q, dates(checkIn, checkOut), guests, rooms, sort, page, size, filters);
    }

    @GetMapping("/properties/{slug}")
    @Operation(summary = "Property detail with room offers for the given dates")
    CatalogDtos.PropertyDetail detail(@PathVariable String slug,
                                      @RequestParam(required = false) LocalDate checkIn,
                                      @RequestParam(required = false) LocalDate checkOut,
                                      @RequestParam(defaultValue = "1") int rooms) {
        validateParty(1, rooms);
        return catalog.detail(slug, dates(checkIn, checkOut), rooms);
    }

    private StayDates dates(LocalDate checkIn, LocalDate checkOut) {
        return checkIn == null && checkOut == null ? null : StayDates.of(checkIn, checkOut, clock);
    }

    private static void validateParty(int guests, int rooms) {
        if (guests < 1 || guests > 30 || rooms < 1 || rooms > 10) {
            throw ApiException.badRequest("INVALID_PARTY", "Số khách hoặc số phòng không hợp lệ");
        }
    }
}
