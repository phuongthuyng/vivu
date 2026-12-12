package com.vivu.payment;

/**
 * What a payment is for. Payment events carry it so each product module only reacts to its own payments;
 * the payment module itself never depends on those modules.
 */
public enum ProductType {
    HOTEL,
    BUS,
    TRAIN,
    FLIGHT
}
