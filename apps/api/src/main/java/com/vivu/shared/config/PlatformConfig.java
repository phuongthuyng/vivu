package com.vivu.shared.config;

import java.time.Clock;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.scheduling.annotation.EnableAsync;
import org.springframework.scheduling.annotation.EnableScheduling;

@Configuration(proxyBeanMethods = false)
@EnableScheduling
@EnableAsync
class PlatformConfig {

    /** Injected everywhere instead of calling {@code Instant.now()} so time is testable. */
    @Bean
    Clock clock() {
        return Clock.systemUTC();
    }
}
