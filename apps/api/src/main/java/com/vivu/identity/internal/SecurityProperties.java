package com.vivu.identity.internal;

import java.time.Duration;
import org.springframework.boot.context.properties.ConfigurationProperties;

@ConfigurationProperties(prefix = "vivu.security")
record SecurityProperties(Jwt jwt, LoginRateLimit loginRateLimit) {

    record Jwt(String issuer, Duration accessTokenTtl, Duration refreshTokenTtl, String privateKey, String publicKey) {
    }

    record LoginRateLimit(int maxAttempts, Duration window) {
    }
}
