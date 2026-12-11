package com.vivu.catalog.internal;

import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import java.util.UUID;

@Entity
@Table(name = "cities")
class City {

    @Id
    private UUID id;
    private String slug;
    private String name;
    private String region;

    protected City() {
    }

    UUID getId() { return id; }
    String getSlug() { return slug; }
    String getName() { return name; }
    String getRegion() { return region; }
}
