/**
 * Booking: the booking aggregate and its state machine (hold → pay → confirm → cancel/refund/expire).
 * Orchestrates catalog, inventory and payment; publishes {@link com.vivu.booking.BookingConfirmed}
 * and {@link com.vivu.booking.BookingCancelled}.
 */
@ApplicationModule(displayName = "Booking")
package com.vivu.booking;

import org.springframework.modulith.ApplicationModule;
