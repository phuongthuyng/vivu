package com.vivu.flight.internal;

import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.function.Function;
import java.util.stream.Collectors;

/** Domestic airports served by the simulator. */
final class Airports {

    record Airport(String code, String city, String name, double lat, double lng) {
    }

    static final List<Airport> ALL = List.of(
            new Airport("SGN", "TP.HCM", "Tân Sơn Nhất", 10.818, 106.652),
            new Airport("HAN", "Hà Nội", "Nội Bài", 21.221, 105.807),
            new Airport("DAD", "Đà Nẵng", "Đà Nẵng", 16.044, 108.199),
            new Airport("PQC", "Phú Quốc", "Phú Quốc", 10.170, 103.993),
            new Airport("DLI", "Đà Lạt", "Liên Khương", 11.750, 108.367),
            new Airport("CXR", "Nha Trang", "Cam Ranh", 11.998, 109.219));

    private static final Map<String, Airport> BY_CODE = ALL.stream().collect(Collectors.toMap(Airport::code, Function.identity()));

    private Airports() {
    }

    static Optional<Airport> find(String code) {
        return Optional.ofNullable(code == null ? null : BY_CODE.get(code.toUpperCase()));
    }

    /** Block time: taxi + cruise at ~720 km/h, rounded to 5 minutes. */
    static int durationMinutes(Airport a, Airport b) {
        double dLat = Math.toRadians(b.lat() - a.lat());
        double dLng = Math.toRadians(b.lng() - a.lng());
        double h = Math.pow(Math.sin(dLat / 2), 2)
                + Math.cos(Math.toRadians(a.lat())) * Math.cos(Math.toRadians(b.lat())) * Math.pow(Math.sin(dLng / 2), 2);
        double km = 6371 * 2 * Math.asin(Math.sqrt(h));
        return (int) (Math.round((30 + km / 12) / 5) * 5);
    }
}
