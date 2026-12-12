package com.vivu.transport.internal;

import static org.assertj.core.api.Assertions.assertThat;

import org.junit.jupiter.api.Test;

class TransportRulesTest {

    @Test
    void cancellationKeepsTenPercentRoundedDownToThousands() {
        assertThat(TransportOrderService.refundFor(1_440_000L)).isEqualTo(1_296_000L);
        assertThat(TransportOrderService.refundFor(355_500L)).isEqualTo(319_000L);
    }

    @Test
    void ticketStatusTransitions() {
        assertThat(TicketStatus.PENDING_PAYMENT.next()).contains(TicketStatus.CONFIRMED, TicketStatus.EXPIRED);
        assertThat(TicketStatus.CONFIRMED.next()).containsExactly(TicketStatus.CANCELLED);
        assertThat(TicketStatus.EXPIRED.next()).isEmpty();
    }
}
