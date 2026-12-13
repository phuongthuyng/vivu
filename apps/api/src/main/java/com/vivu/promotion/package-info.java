/**
 * Promotions: voucher codes with validity windows, minimum order, percentage or fixed discounts, a global usage limit
 * and one redemption per customer. Redemption is atomic with the order that uses it.
 */
@ApplicationModule(displayName = "Promotion")
package com.vivu.promotion;

import org.springframework.modulith.ApplicationModule;
