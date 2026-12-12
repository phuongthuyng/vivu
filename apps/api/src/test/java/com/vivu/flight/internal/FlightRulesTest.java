package com.vivu.flight.internal;

import static org.assertj.core.api.Assertions.assertThat;

import org.junit.jupiter.api.Test;

class FlightRulesTest {

    @Test
    void refundRulesPerFareFamily() {
        assertThat(FlightService.refundFor("SAVER", 2_000_000, 2)).isZero();
        assertThat(FlightService.refundFor("FLEX", 2_000_000, 2)).isEqualTo(1_400_000);
        assertThat(FlightService.refundFor("FLEX", 200_000, 1)).isZero();
        assertThat(FlightService.refundFor("BUSINESS", 5_000_000, 1)).isEqualTo(5_000_000);
    }

    @Test
    void blockTimeGrowsWithDistance() {
        var sgn = Airports.find("SGN").orElseThrow();
        int toHanoi = Airports.durationMinutes(sgn, Airports.find("HAN").orElseThrow());
        int toDalat = Airports.durationMinutes(sgn, Airports.find("DLI").orElseThrow());
        assertThat(toHanoi).isBetween(120, 140);
        assertThat(toDalat).isLessThan(toHanoi).isGreaterThanOrEqualTo(45);
    }
}
