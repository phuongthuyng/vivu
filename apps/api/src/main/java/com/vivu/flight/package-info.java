/**
 * Flights: search, fare re-validation, PNR holds and ticketing through a {@code FlightSupplier} port.
 * The default adapter is a realistic GDS simulator (latency, transient failures, fare changes, ticketing failures);
 * see docs/adr/0004-simulated-suppliers.md and 0006-flight-booking-saga.md.
 */
@ApplicationModule(displayName = "Flight")
package com.vivu.flight;

import org.springframework.modulith.ApplicationModule;
