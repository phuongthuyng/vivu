package com.vivu.catalog.internal;

import java.util.Collection;
import java.util.List;
import java.util.Optional;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;

interface CityRepository extends JpaRepository<City, UUID> {
}

interface PropertyRepository extends JpaRepository<Property, UUID> {

    /**
     * Accent-insensitive search ("da lat" matches "Đà Lạt") using Postgres {@code unaccent}.
     * Both patterns are pre-built by the caller; "%" means "no filter".
     */
    @Query("""
            select p from Property p join fetch p.city c
            where p.status = com.vivu.catalog.internal.Property.Status.ACTIVE
              and c.slug like :cityPattern
              and (cast(function('unaccent', lower(p.name)) as String) like :textPattern
                   or cast(function('unaccent', lower(c.name)) as String) like :textPattern)
            """)
    List<Property> search(String cityPattern, String textPattern);

    @Query("select p from Property p join fetch p.city where p.slug = :slug")
    Optional<Property> findBySlug(String slug);

    @Query("select p from Property p join fetch p.city where p.id in :ids")
    List<Property> findAllWithCity(Collection<UUID> ids);

    @Query("select p from Property p join fetch p.city where p.ownerId = :ownerId order by p.name")
    List<Property> findByOwnerId(UUID ownerId);
}

interface RoomTypeRepository extends JpaRepository<RoomType, UUID> {
    List<RoomType> findByPropertyIdIn(Collection<UUID> propertyIds);

    List<RoomType> findByPropertyIdOrderByBasePriceAsc(UUID propertyId);
}
