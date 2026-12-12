package com.vivu.transport.internal;

import java.util.EnumSet;
import java.util.Set;

enum TicketStatus {
    PENDING_PAYMENT, CONFIRMED, CANCELLED, EXPIRED;

    Set<TicketStatus> next() {
        return switch (this) {
            case PENDING_PAYMENT -> EnumSet.of(CONFIRMED, CANCELLED, EXPIRED);
            case CONFIRMED -> EnumSet.of(CANCELLED);
            case CANCELLED, EXPIRED -> EnumSet.noneOf(TicketStatus.class);
        };
    }
}
