/**
 * Transport: bus and train trips with seat-level inventory, seat holds and ticket orders.
 * Uses the payment module for checkout and publishes {@link com.vivu.transport.TicketConfirmed}.
 */
@ApplicationModule(displayName = "Transport (bus & train)")
package com.vivu.transport;

import org.springframework.modulith.ApplicationModule;
