package com.vivu.booking.internal;

import static org.assertj.core.api.Assertions.assertThat;

import java.util.HashSet;
import java.util.Set;
import org.junit.jupiter.api.Test;

class BookingCodeGeneratorTest {

    @Test
    void codesAreReadableAndUnambiguous() {
        Set<String> seen = new HashSet<>();
        for (int i = 0; i < 10_000; i++) {
            String code = BookingCodeGenerator.next();
            assertThat(code).matches("VV-[2-9A-HJ-NP-Z]{6}");
            seen.add(code);
        }
        assertThat(seen).hasSizeGreaterThan(9_990); // 32^6 ≈ 1e9 combinations; collisions are also caught by a DB unique index
    }
}
