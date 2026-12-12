package com.vivu.support;

import com.vivu.TestcontainersConfiguration;
import java.lang.annotation.ElementType;
import java.lang.annotation.Retention;
import java.lang.annotation.RetentionPolicy;
import java.lang.annotation.Target;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.context.annotation.Import;
import org.springframework.test.context.TestPropertySource;

/** Full application on a random port, real Postgres + Redis (Testcontainers) and the demo seed data. */
@Target(ElementType.TYPE)
@Retention(RetentionPolicy.RUNTIME)
@SpringBootTest(webEnvironment = SpringBootTest.WebEnvironment.RANDOM_PORT)
@Import(TestcontainersConfiguration.class)
@TestPropertySource(properties = {
        "spring.flyway.locations=classpath:db/migration,classpath:db/seed",
        "vivu.booking.expiry-sweep-interval=PT1H",
        // Deterministic supplier by default; flight tests switch individual behaviours on explicitly.
        "vivu.flight.simulator.max-latency-ms=0",
        "vivu.flight.simulator.search-failure-rate=0",
        "vivu.flight.simulator.fare-change-rate=0",
        "vivu.flight.simulator.ticketing-failure-rate=0"
})
public @interface IntegrationTest {
}
