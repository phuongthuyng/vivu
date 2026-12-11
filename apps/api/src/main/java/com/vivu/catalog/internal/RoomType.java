package com.vivu.catalog.internal;

import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import jakarta.persistence.Version;
import java.util.UUID;

@Entity
@Table(name = "room_types")
class RoomType {

    @Id
    private UUID id;
    private UUID propertyId;
    private String name;
    private String description;
    private Short sizeM2;
    private String bedType;
    private short maxOccupancy;
    private long basePrice;
    private boolean breakfastIncluded;
    @Version
    private long version;

    protected RoomType() {
    }

    UUID getId() { return id; }
    UUID getPropertyId() { return propertyId; }
    String getName() { return name; }
    String getDescription() { return description; }
    Short getSizeM2() { return sizeM2; }
    String getBedType() { return bedType; }
    int getMaxOccupancy() { return maxOccupancy; }
    long getBasePrice() { return basePrice; }
    boolean isBreakfastIncluded() { return breakfastIncluded; }
}
