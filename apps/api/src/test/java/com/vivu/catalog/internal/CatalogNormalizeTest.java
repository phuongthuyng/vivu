package com.vivu.catalog.internal;

import static org.assertj.core.api.Assertions.assertThat;

import org.junit.jupiter.api.Test;

class CatalogNormalizeTest {

    @Test
    void stripsVietnameseDiacriticsLikePostgresUnaccent() {
        assertThat(CatalogService.normalize("  Đà Lạt ")).isEqualTo("da lat");
        assertThat(CatalogService.normalize("Phú Quốc")).isEqualTo("phu quoc");
        assertThat(CatalogService.normalize("Hội An")).isEqualTo("hoi an");
    }

    @Test
    void removesLikeWildcards() {
        assertThat(CatalogService.normalize("100%_off")).isEqualTo("100off");
        assertThat(CatalogService.normalize(null)).isEmpty();
    }
}
