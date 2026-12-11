/**
 * Inventory: per-night allotment and price per room type, and short-lived holds that reserve rooms
 * while a customer pays. Guarantees that rooms are never oversold, even under heavy concurrency.
 */
@ApplicationModule(displayName = "Inventory")
package com.vivu.inventory;

import org.springframework.modulith.ApplicationModule;
