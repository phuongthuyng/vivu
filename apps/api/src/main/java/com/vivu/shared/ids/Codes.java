package com.vivu.shared.ids;

import java.security.SecureRandom;

/** Human-friendly order codes like {@code VB-8K2QH7}; ambiguous characters (0/O, 1/I) are excluded. */
public final class Codes {

    private static final char[] ALPHABET = "23456789ABCDEFGHJKLMNPQRSTUVWXYZ".toCharArray();
    private static final SecureRandom RANDOM = new SecureRandom();

    private Codes() {
    }

    public static String next(String prefix) {
        char[] out = new char[6];
        for (int i = 0; i < out.length; i++) {
            out[i] = ALPHABET[RANDOM.nextInt(ALPHABET.length)];
        }
        return prefix + "-" + new String(out);
    }
}
