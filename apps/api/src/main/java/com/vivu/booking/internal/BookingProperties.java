package com.vivu.booking.internal;

import java.time.Duration;
import org.springframework.boot.context.properties.ConfigurationProperties;

@ConfigurationProperties(prefix = "vivu.booking")
record BookingProperties(Duration holdTtl, int taxRatePercent, Duration expirySweepInterval) {
}
