package com.personaltoolbox.daily;

import java.time.LocalDate;
import java.util.List;
import java.util.Optional;

/** Lunar day-info port (FR-17-C01). Empty = could not fetch; the composer then falls back to {@link LunarCalendar}. */
public interface CalendarSource {
    Optional<Day> day(LocalDate date);

    record Day(
            int lunarDay,
            int lunarMonth,
            String dayCanChi,
            String monthCanChi,
            String yearCanChi,
            String hoangDao,
            String hacDao,
            String rating,
            String truc,
            String star,
            String napAm,
            List<String> goodHours,
            List<String> good,
            List<String> avoid,
            String wealthDirection,
            String clashDirection,
            List<String> goodAges,
            List<String> badAges,
            String holiday,
            String copyright) {}
}
