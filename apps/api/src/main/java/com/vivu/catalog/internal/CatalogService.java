package com.vivu.catalog.internal;

import com.vivu.catalog.CatalogApi;
import com.vivu.catalog.internal.CatalogDtos.PropertyCard;
import com.vivu.catalog.internal.CatalogDtos.PropertyDetail;
import com.vivu.catalog.internal.CatalogDtos.RoomOffer;
import com.vivu.catalog.internal.CatalogDtos.SearchResponse;
import com.vivu.inventory.InventoryApi;
import com.vivu.inventory.InventoryApi.Quote;
import com.vivu.shared.error.ApiException;
import com.vivu.shared.time.StayDates;
import java.text.Collator;
import java.text.Normalizer;
import java.util.Collection;
import java.util.Comparator;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Optional;
import java.util.Set;
import java.util.UUID;
import java.util.stream.Collectors;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@Transactional(readOnly = true)
class CatalogService implements CatalogApi {

    enum Sort { RECOMMENDED, PRICE_ASC, PRICE_DESC, RATING }

    private final PropertyRepository properties;
    private final RoomTypeRepository roomTypes;
    private final CityRepository cities;
    private final InventoryApi inventory;

    CatalogService(PropertyRepository properties, RoomTypeRepository roomTypes, CityRepository cities,
                   InventoryApi inventory) {
        this.properties = properties;
        this.roomTypes = roomTypes;
        this.cities = cities;
        this.inventory = inventory;
    }

    List<CatalogDtos.CityResponse> cities() {
        // Vietnamese collation: "Đà Lạt" sorts with D, not after Z as the database's byte order would put it.
        Collator vi = Collator.getInstance(Locale.of("vi", "VN"));
        return cities.findAll().stream()
                .sorted(Comparator.comparing(City::getName, vi))
                .map(c -> new CatalogDtos.CityResponse(c.getSlug(), c.getName(), c.getRegion())).toList();
    }

    /**
     * Search is done in memory after a single DB query per table. That is fine for thousands of properties;
     * docs/roadmap.md describes moving to OpenSearch once the catalogue grows.
     */
    /** Optional search filters (all nullable). Nightly price filters apply to the live price when dates are given. */
    record Filters(Long minPrice, Long maxPrice, Integer minStars, Set<String> amenities, Set<String> types) {
        static final Filters NONE = new Filters(null, null, null, Set.of(), Set.of());

        boolean accepts(PropertyCard c) {
            Long price = c.nightlyPriceFrom();
            return (minPrice == null || (price != null && price >= minPrice))
                    && (maxPrice == null || (price != null && price <= maxPrice))
                    && (minStars == null || (c.starRating() != null && c.starRating() >= minStars))
                    && (amenities.isEmpty() || c.amenities().containsAll(amenities))
                    && (types.isEmpty() || types.contains(c.propertyType()));
        }
    }

    SearchResponse search(String city, String text, StayDates dates, int guests, int rooms, Sort sort, int page, int size) {
        return search(city, text, dates, guests, rooms, sort, page, size, Filters.NONE);
    }

    SearchResponse search(String city, String text, StayDates dates, int guests, int rooms, Sort sort, int page, int size,
                          Filters filters) {
        List<Property> found = properties.search(city == null || city.isBlank() ? "%" : city,
                "%" + normalize(text) + "%");
        Map<UUID, List<RoomType>> roomsByProperty = roomTypes.findByPropertyIdIn(
                        found.stream().map(Property::getId).toList()).stream()
                .collect(Collectors.groupingBy(RoomType::getPropertyId));
        Map<UUID, Quote> quotes = dates == null ? Map.of() : inventory.quote(
                roomsByProperty.values().stream().flatMap(List::stream).map(RoomType::getId).toList(),
                dates.checkIn(), dates.checkOut(), rooms);

        List<PropertyCard> cards = found.stream()
                .map(p -> card(p, roomsByProperty.getOrDefault(p.getId(), List.of()), quotes, dates, guests, rooms))
                .filter(c -> dates == null || Boolean.TRUE.equals(c.available()))
                .filter(filters::accepts)
                .sorted(comparator(sort))
                .toList();
        int from = Math.min(page * size, cards.size());
        int to = Math.min(from + size, cards.size());
        return new SearchResponse(cards.subList(from, to), page, size, cards.size(),
                dates == null ? null : dates.checkIn(), dates == null ? null : dates.checkOut(),
                dates == null ? null : dates.nights());
    }

    PropertyDetail detail(String slug, StayDates dates, int rooms) {
        Property p = properties.findBySlug(slug).filter(Property::isActive)
                .orElseThrow(() -> ApiException.notFound("PROPERTY_NOT_FOUND", "Không tìm thấy chỗ ở"));
        List<RoomType> types = roomTypes.findByPropertyIdOrderByBasePriceAsc(p.getId());
        Map<UUID, Quote> quotes = dates == null ? Map.of()
                : inventory.quote(types.stream().map(RoomType::getId).toList(), dates.checkIn(), dates.checkOut(), rooms);
        List<RoomOffer> offers = types.stream().map(rt -> {
            Quote q = quotes.get(rt.getId());
            return new RoomOffer(rt.getId(), rt.getName(), rt.getDescription(), rt.getSizeM2(), rt.getBedType(),
                    rt.getMaxOccupancy(), rt.isBreakfastIncluded(), rt.getBasePrice(),
                    dates == null ? null : q != null && q.available(),
                    q == null ? null : q.availableRooms(),
                    q == null ? null : q.averageNightlyPrice(),
                    q == null ? null : q.totalPrice());
        }).toList();
        return new PropertyDetail(p.getId(), p.getSlug(), p.getName(), p.getCity().getName(), p.getCity().getSlug(),
                p.getPropertyType(), p.getStarRating(), p.getAddress(), p.getDescription(), p.getLatitude(),
                p.getLongitude(), p.getCoverImage(), p.getReviewScore(), p.getReviewCount(),
                p.getAmenities().stream().sorted().toList(), p.getCheckInTime(), p.getCheckOutTime(),
                p.getFreeCancellationHours(), offers);
    }

    @Override
    public List<PropertyCardView> findCards(Collection<UUID> propertyIds) {
        if (propertyIds.isEmpty()) {
            return List.of();
        }
        List<Property> found = properties.findAllWithCity(propertyIds);
        Map<UUID, Long> minBase = roomTypes.findByPropertyIdIn(propertyIds).stream()
                .collect(Collectors.toMap(RoomType::getPropertyId, RoomType::getBasePrice, Math::min));
        return found.stream().map(p -> new PropertyCardView(p.getId(), p.getSlug(), p.getName(), p.getCity().getName(),
                p.getCoverImage(), p.getStarRating() == null ? 0 : p.getStarRating(), p.getReviewScore(), p.getReviewCount(),
                minBase.get(p.getId()))).toList();
    }

    @Override
    public Optional<RoomTypeSnapshot> findRoomType(UUID roomTypeId) {
        return roomTypes.findById(roomTypeId).flatMap(rt -> properties.findById(rt.getPropertyId()).map(p ->
                new RoomTypeSnapshot(rt.getId(), rt.getName(), rt.getMaxOccupancy(), p.getId(), p.getName(),
                        p.getOwnerId(), p.getFreeCancellationHours(), p.getCheckInTime(), p.isActive())));
    }

    @Override
    public List<OwnedProperty> findPropertiesOwnedBy(UUID ownerId) {
        List<Property> owned = properties.findByOwnerId(ownerId);
        Map<UUID, List<RoomType>> byProperty = roomTypes.findByPropertyIdIn(owned.stream().map(Property::getId).toList())
                .stream().collect(Collectors.groupingBy(RoomType::getPropertyId));
        return owned.stream().map(p -> new OwnedProperty(p.getId(), p.getSlug(), p.getName(), p.getCity().getName(),
                byProperty.getOrDefault(p.getId(), List.of()).stream()
                        .sorted(Comparator.comparingLong(RoomType::getBasePrice))
                        .map(rt -> new RoomTypeRef(rt.getId(), rt.getName(), rt.getBasePrice())).toList())).toList();
    }

    private static PropertyCard card(Property p, List<RoomType> types, Map<UUID, Quote> quotes, StayDates dates,
                                     int guests, int rooms) {
        Long nightlyFrom;
        Long totalFrom;
        Boolean available;
        if (dates == null) {
            available = null;
            totalFrom = null;
            nightlyFrom = types.stream().map(RoomType::getBasePrice).min(Long::compare).orElse(null);
        } else {
            Optional<Quote> best = types.stream()
                    .filter(rt -> rt.getMaxOccupancy() * rooms >= guests)
                    .map(rt -> quotes.get(rt.getId()))
                    .filter(q -> q != null && q.available())
                    .min(Comparator.comparingLong(Quote::totalPrice));
            available = best.isPresent();
            totalFrom = best.map(Quote::totalPrice).orElse(null);
            nightlyFrom = best.map(Quote::averageNightlyPrice).orElse(null);
        }
        return new PropertyCard(p.getId(), p.getSlug(), p.getName(), p.getCity().getName(), p.getCity().getSlug(),
                p.getPropertyType(), p.getStarRating(), p.getAddress(), p.getCoverImage(), p.getReviewScore(),
                p.getReviewCount(), p.getAmenities().stream().sorted().toList(), p.getFreeCancellationHours() > 0,
                available, nightlyFrom, totalFrom);
    }

    private static Comparator<PropertyCard> comparator(Sort sort) {
        Comparator<PropertyCard> byPrice = Comparator.comparing(PropertyCard::nightlyPriceFrom,
                Comparator.nullsLast(Comparator.naturalOrder()));
        Comparator<PropertyCard> byRating = Comparator.comparing(PropertyCard::reviewScore,
                Comparator.nullsLast(Comparator.reverseOrder()));
        return switch (sort) {
            case PRICE_ASC -> byPrice;
            case PRICE_DESC -> byPrice.reversed();
            case RATING -> byRating;
            // Simple, explainable ranking: rating weighted by review volume.
            case RECOMMENDED -> Comparator.comparingDouble((PropertyCard c) ->
                    -(c.reviewScore() == null ? 0 : c.reviewScore().doubleValue()) * Math.log10(10 + c.reviewCount()));
        };
    }

    /** Lower-case and strip Vietnamese diacritics, matching Postgres {@code unaccent(lower(x))}. */
    static String normalize(String text) {
        if (text == null || text.isBlank()) {
            return "";
        }
        String lower = text.trim().toLowerCase(Locale.ROOT).replace('đ', 'd');
        return Normalizer.normalize(lower, Normalizer.Form.NFD).replaceAll("\\p{M}", "")
                .replace("%", "").replace("_", "");
    }
}
