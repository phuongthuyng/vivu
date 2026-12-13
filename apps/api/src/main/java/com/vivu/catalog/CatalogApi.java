package com.vivu.catalog;

import java.time.LocalTime;
import java.util.Collection;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

/** Public API of the catalog module, used by booking and the partner Extranet. */
public interface CatalogApi {

    Optional<RoomTypeSnapshot> findRoomType(UUID roomTypeId);

    List<OwnedProperty> findPropertiesOwnedBy(UUID ownerId);

    /** Compact cards for lists such as favourites. Unknown ids are skipped. */
    List<PropertyCardView> findCards(Collection<UUID> propertyIds);

    record PropertyCardView(UUID id, String slug, String name, String city, String coverImage, int starRating,
                            java.math.BigDecimal reviewScore, int reviewCount, Long priceFrom) {
    }

    /** Everything a booking needs to copy at booking time (names and policy can change later). */
    record RoomTypeSnapshot(UUID roomTypeId, String roomTypeName, int maxOccupancy, UUID propertyId,
                            String propertyName, UUID ownerId, int freeCancellationHours, LocalTime checkInTime,
                            boolean bookable) {
    }

    record OwnedProperty(UUID id, String slug, String name, String city, List<RoomTypeRef> roomTypes) {
    }

    record RoomTypeRef(UUID id, String name, long basePrice) {
    }
}
