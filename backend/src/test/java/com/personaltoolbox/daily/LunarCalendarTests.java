package com.personaltoolbox.daily;

import static org.assertj.core.api.Assertions.assertThat;

import com.personaltoolbox.daily.LunarCalendar.LunarDate;
import java.time.LocalDate;
import org.junit.jupiter.api.Test;

/** FR-17-C01 / SC-004: dates checked against common Vietnamese perpetual calendars. */
class LunarCalendarTests {
    private static LunarDate lunar(int y, int m, int d) {
        return LunarCalendar.toLunar(LocalDate.of(y, m, d));
    }

    @Test
    void knownNewYearsAndLeapMonths() {
        assertThat(lunar(2026, 2, 17)).isEqualTo(new LunarDate(1, 1, 2026, false)); // Tết Bính Ngọ
        assertThat(lunar(2026, 2, 16)).isEqualTo(new LunarDate(29, 12, 2025, false)); // Giao thừa Ất Tỵ
        assertThat(lunar(2024, 2, 10)).isEqualTo(new LunarDate(1, 1, 2024, false)); // Tết Giáp Thìn
        assertThat(lunar(2023, 3, 22)).isEqualTo(new LunarDate(1, 2, 2023, true)); // tháng 2 nhuận Quý Mão
        assertThat(lunar(2025, 7, 25)).isEqualTo(new LunarDate(1, 6, 2025, true)); // tháng 6 nhuận Ất Tỵ
        assertThat(lunar(2000, 1, 1)).isEqualTo(new LunarDate(25, 11, 1999, false));
    }

    @Test
    void canChiGodsHoursNapAmAndTaboos() {
        var y2k = LunarCalendar.info(LocalDate.of(2000, 1, 1));
        assertThat(y2k.dayCanChi()).isEqualTo("Mậu Ngọ");
        assertThat(y2k.yearCanChi()).isEqualTo("Kỷ Mão");
        assertThat(y2k.napAm()).isEqualTo("Thiên Thượng Hỏa");
        // Ngọ day: Thanh Long at Thân → hoàng đạo hours Tý, Sửu, Mão, Ngọ, Thân, Dậu.
        assertThat(y2k.goodHours())
                .containsExactly(
                        "Tý (23h-1h)",
                        "Sửu (1h-3h)",
                        "Mão (5h-7h)",
                        "Ngọ (11h-13h)",
                        "Thân (15h-17h)",
                        "Dậu (17h-19h)");
        var tet = LunarCalendar.info(LocalDate.of(2026, 2, 17));
        assertThat(tet.yearCanChi()).isEqualTo("Bính Ngọ");
        assertThat(tet.monthCanChi()).isEqualTo("Canh Dần");
        assertThat(tet.taboos()).isEmpty();
        // Mùng 5 tháng Giêng 2026 = 21/02/2026: Nguyệt kỵ; mùng 3 = 19/02/2026: Tam nương.
        assertThat(LunarCalendar.info(LocalDate.of(2026, 2, 21)).taboos()).containsExactly("Nguyệt kỵ");
        assertThat(LunarCalendar.info(LocalDate.of(2026, 2, 19)).taboos()).containsExactly("Tam nương");
    }
}
