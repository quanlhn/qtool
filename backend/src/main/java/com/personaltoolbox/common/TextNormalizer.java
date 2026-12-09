package com.personaltoolbox.common;

import java.text.Normalizer;
import java.util.Locale;

/** Accent- and case-insensitive form for Vietnamese search (same rule as frontend normalizeCatalogText). */
public final class TextNormalizer {
    private TextNormalizer() {}

    public static String forSearch(String text) {
        String decomposed = Normalizer.normalize(text == null ? "" : text, Normalizer.Form.NFD);
        return decomposed
                .replaceAll("\\p{M}+", "")
                .replace('đ', 'd')
                .replace('Đ', 'D')
                .toLowerCase(Locale.ROOT);
    }

    /** LIKE pattern matching the literal text anywhere; '!' is the escape character. */
    public static String containsPattern(String query) {
        String escaped = forSearch(query).replace("!", "!!").replace("%", "!%").replace("_", "!_");
        return "%" + escaped + "%";
    }
}
