package com.vivu.catalog.internal;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalTime;
import java.util.List;
import java.util.UUID;

final class CatalogDtos {

    private CatalogDtos() {
    }

    record CityResponse(String slug, String name, String region) {
    }

    record PropertyCard(UUID id, String slug, String name, String city, String citySlug, String propertyType,
                        Short starRating, String address, String coverImage, BigDecimal reviewScore, int reviewCount,
                        List<String> amenities, boolean freeCancellation,
                        Boolean available, Long nightlyPriceFrom, Long totalPrice) {
    }

    record SearchResponse(List<PropertyCard> items, int page, int size, long total, LocalDate checkIn,
                          LocalDate checkOut, Integer nights) {
    }

    record RoomOffer(UUID id, String name, String description, Short sizeM2, String bedType, int maxOccupancy,
                     boolean breakfastIncluded, long basePrice, Boolean available, Integer availableRooms,
                     Long nightlyPrice, Long totalPrice) {
    }

    record PropertyDetail(UUID id, String slug, String name, String city, String citySlug, String propertyType,
                          Short starRating, String address, String description, Double latitude, Double longitude,
                          String coverImage, BigDecimal reviewScore, int reviewCount, List<String> amenities,
                          LocalTime checkInTime, LocalTime checkOutTime, int freeCancellationHours,
                          List<RoomOffer> rooms) {
    }
}
