-- Catalog module: destinations, properties (hotels/resorts/homestays) and their room types.
CREATE TABLE cities (
    id      UUID PRIMARY KEY,
    slug    VARCHAR(60)  NOT NULL UNIQUE,
    name    VARCHAR(100) NOT NULL,
    region  VARCHAR(60)  NOT NULL
);

CREATE TABLE properties (
    id                     UUID PRIMARY KEY,
    slug                   VARCHAR(120) NOT NULL UNIQUE,
    name                   VARCHAR(160) NOT NULL,
    city_id                UUID         NOT NULL REFERENCES cities (id),
    owner_id               UUID         NOT NULL,
    property_type          VARCHAR(30)  NOT NULL,
    star_rating            SMALLINT,
    address                VARCHAR(255) NOT NULL,
    description            TEXT,
    latitude               DOUBLE PRECISION,
    longitude              DOUBLE PRECISION,
    cover_image            VARCHAR(255),
    review_score           NUMERIC(2, 1),
    review_count           INTEGER      NOT NULL DEFAULT 0,
    check_in_time          TIME         NOT NULL DEFAULT '14:00',
    check_out_time         TIME         NOT NULL DEFAULT '12:00',
    free_cancellation_hours INTEGER     NOT NULL DEFAULT 48,
    status                 VARCHAR(20)  NOT NULL DEFAULT 'ACTIVE',
    created_at             TIMESTAMPTZ  NOT NULL DEFAULT now(),
    version                BIGINT       NOT NULL DEFAULT 0
);
CREATE INDEX ix_properties_city ON properties (city_id) WHERE status = 'ACTIVE';
CREATE INDEX ix_properties_owner ON properties (owner_id);

CREATE TABLE property_amenities (
    property_id UUID        NOT NULL REFERENCES properties (id) ON DELETE CASCADE,
    amenity     VARCHAR(40) NOT NULL,
    PRIMARY KEY (property_id, amenity)
);

CREATE TABLE room_types (
    id            UUID PRIMARY KEY,
    property_id   UUID         NOT NULL REFERENCES properties (id) ON DELETE CASCADE,
    name          VARCHAR(120) NOT NULL,
    description   TEXT,
    size_m2       SMALLINT,
    bed_type      VARCHAR(80),
    max_occupancy SMALLINT     NOT NULL,
    base_price    BIGINT       NOT NULL CHECK (base_price >= 0),
    breakfast_included BOOLEAN NOT NULL DEFAULT FALSE,
    version       BIGINT       NOT NULL DEFAULT 0
);
CREATE INDEX ix_room_types_property ON room_types (property_id);
