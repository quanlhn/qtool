package com.personaltoolbox.common;

import static org.assertj.core.api.Assertions.assertThat;

import org.junit.jupiter.api.Test;

class TextNormalizerTests {
    @Test
    void removesVietnameseAccentsAndCase() {
        assertThat(TextNormalizer.forSearch("Họp Nhóm ĐẦU tuần")).isEqualTo("hop nhom dau tuan");
    }

    @Test
    void escapesLikeWildcardsLiterally() {
        assertThat(TextNormalizer.containsPattern("50%_a!")).isEqualTo("%50!%!_a!!%");
    }
}
