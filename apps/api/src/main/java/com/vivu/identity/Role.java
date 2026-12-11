package com.vivu.identity;

/** Coarse-grained roles carried in the JWT {@code roles} claim. */
public enum Role {
    /** Travellers booking on the app/web. */
    CUSTOMER,
    /** Hotel / bus operator staff using the Extranet. */
    PARTNER,
    /** Vivu internal staff using the Admin console. */
    ADMIN
}
