package com.vivu.favorite.internal;

import com.vivu.catalog.CatalogApi;
import com.vivu.shared.error.ApiException;
import com.vivu.shared.security.CurrentUser;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import java.sql.Timestamp;
import java.time.Clock;
import java.util.List;
import java.util.UUID;
import org.springframework.http.HttpStatus;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

/** Small module: the controller talks to its single table directly; there is no domain logic to separate. */
@RestController
@RequestMapping("/api/v1/favorites")
@Tag(name = "Favorites")
class FavoriteController {

    private final JdbcClient jdbc;
    private final CatalogApi catalog;
    private final Clock clock;

    FavoriteController(JdbcClient jdbc, CatalogApi catalog, Clock clock) {
        this.jdbc = jdbc;
        this.catalog = catalog;
        this.clock = clock;
    }

    @GetMapping
    @Operation(summary = "Saved properties, newest first")
    List<CatalogApi.PropertyCardView> list() {
        List<UUID> ids = ids();
        var cards = catalog.findCards(ids);
        return ids.stream().flatMap(id -> cards.stream().filter(c -> c.id().equals(id))).toList();
    }

    @GetMapping("/ids")
    @Operation(summary = "Ids of saved properties (to render heart states)")
    List<UUID> ids() {
        return jdbc.sql("SELECT property_id FROM favorites WHERE user_id = :u ORDER BY created_at DESC")
                .param("u", CurrentUser.id()).query(UUID.class).list();
    }

    @PutMapping("/{propertyId}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    @Transactional
    @Operation(summary = "Save a property (idempotent)")
    void add(@PathVariable UUID propertyId) {
        if (catalog.findCards(List.of(propertyId)).isEmpty()) {
            throw ApiException.notFound("PROPERTY_NOT_FOUND", "Không tìm thấy chỗ ở");
        }
        jdbc.sql("""
                        INSERT INTO favorites (user_id, property_id, created_at) VALUES (:u, :p, :now)
                        ON CONFLICT DO NOTHING
                        """)
                .param("u", CurrentUser.id()).param("p", propertyId).param("now", Timestamp.from(clock.instant())).update();
    }

    @DeleteMapping("/{propertyId}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    @Operation(summary = "Remove a saved property (idempotent)")
    void remove(@PathVariable UUID propertyId) {
        jdbc.sql("DELETE FROM favorites WHERE user_id = :u AND property_id = :p")
                .param("u", CurrentUser.id()).param("p", propertyId).update();
    }
}
