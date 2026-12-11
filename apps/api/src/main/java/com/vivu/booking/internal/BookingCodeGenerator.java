package com.vivu.booking.internal;

import java.security.SecureRandom;

/** Human-friendly codes like {@code VV-8K2QH7}; ambiguous characters (0/O, 1/I) are excluded. */
final class BookingCodeGenerator {

    private static final char[] ALPHABET = "23456789ABCDEFGHJKLMNPQRSTUVWXYZ".toCharArray();
    private static final SecureRandom RANDOM = new SecureRandom();

    private BookingCodeGenerator() {
    }

    static String next() {
        char[] out = new char[6];
        for (int i = 0; i < out.length; i++) {
            out[i] = ALPHABET[RANDOM.nextInt(ALPHABET.length)];
        }
        return "VV-" + new String(out);
    }
}
