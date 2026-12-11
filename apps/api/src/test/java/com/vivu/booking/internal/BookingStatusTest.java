package com.vivu.booking.internal;

import static com.vivu.booking.BookingStatus.CANCELLED;
import static com.vivu.booking.BookingStatus.COMPLETED;
import static com.vivu.booking.BookingStatus.CONFIRMED;
import static com.vivu.booking.BookingStatus.EXPIRED;
import static com.vivu.booking.BookingStatus.PENDING_PAYMENT;
import static org.assertj.core.api.Assertions.assertThat;

import com.vivu.booking.BookingStatus;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.EnumSource;
import org.junit.jupiter.api.Test;

class BookingStatusTest {

    @Test
    void pendingBookingCanBeConfirmedCancelledOrExpired() {
        assertThat(PENDING_PAYMENT.next()).containsExactlyInAnyOrder(CONFIRMED, CANCELLED, EXPIRED);
    }

    @Test
    void confirmedBookingCannotExpire() {
        assertThat(CONFIRMED.canTransitionTo(EXPIRED)).isFalse();
        assertThat(CONFIRMED.canTransitionTo(CANCELLED)).isTrue();
    }

    @ParameterizedTest
    @EnumSource(value = BookingStatus.class, names = {"CANCELLED", "EXPIRED", "COMPLETED"})
    void terminalStatesAreFinal(BookingStatus terminal) {
        assertThat(terminal.next()).isEmpty();
    }

    @Test
    void completedIsOnlyReachableFromConfirmed() {
        for (BookingStatus s : BookingStatus.values()) {
            assertThat(s.canTransitionTo(COMPLETED)).isEqualTo(s == CONFIRMED);
        }
    }
}
