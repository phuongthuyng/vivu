package com.vivu.catalog.internal;

import jakarta.persistence.CollectionTable;
import jakarta.persistence.Column;
import jakarta.persistence.ElementCollection;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.FetchType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.Table;
import jakarta.persistence.Version;
import java.math.BigDecimal;
import java.time.LocalTime;
import java.util.HashSet;
import java.util.Set;
import java.util.UUID;
import org.hibernate.annotations.BatchSize;

@Entity
@Table(name = "properties")
class Property {

    enum Status { ACTIVE, PENDING_REVIEW, SUSPENDED }

    @Id
    private UUID id;
    private String slug;
    private String name;
    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "city_id")
    private City city;
    private UUID ownerId;
    private String propertyType;
    private Short starRating;
    private String address;
    private String description;
    private Double latitude;
    private Double longitude;
    private String coverImage;
    private BigDecimal reviewScore;
    private int reviewCount;
    private LocalTime checkInTime;
    private LocalTime checkOutTime;
    private int freeCancellationHours;
    @Enumerated(EnumType.STRING)
    private Status status;
    @Version
    private long version;

    @ElementCollection(fetch = FetchType.EAGER)
    @CollectionTable(name = "property_amenities", joinColumns = @JoinColumn(name = "property_id"))
    @Column(name = "amenity")
    @BatchSize(size = 50)
    private Set<String> amenities = new HashSet<>();

    protected Property() {
    }

    boolean isActive() { return status == Status.ACTIVE; }

    UUID getId() { return id; }
    String getSlug() { return slug; }
    String getName() { return name; }
    City getCity() { return city; }
    UUID getOwnerId() { return ownerId; }
    String getPropertyType() { return propertyType; }
    Short getStarRating() { return starRating; }
    String getAddress() { return address; }
    String getDescription() { return description; }
    Double getLatitude() { return latitude; }
    Double getLongitude() { return longitude; }
    String getCoverImage() { return coverImage; }
    BigDecimal getReviewScore() { return reviewScore; }
    int getReviewCount() { return reviewCount; }
    LocalTime getCheckInTime() { return checkInTime; }
    LocalTime getCheckOutTime() { return checkOutTime; }
    int getFreeCancellationHours() { return freeCancellationHours; }
    Set<String> getAmenities() { return amenities; }
}
