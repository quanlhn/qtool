package com.personaltoolbox.daily;

import java.time.Instant;
import java.time.LocalDate;
import java.time.LocalTime;
import java.time.ZoneId;
import java.time.ZonedDateTime;

/** Next send time for FR-17-D03/D05. Bit 0 of the mask = Monday … bit 6 = Sunday. */
public final class DigestSchedule {
    private DigestSchedule() {}

    public static final int EVERY_DAY = 0b111_1111;

    /**
     * First occurrence strictly after {@code after}. ZonedDateTime.of moves a time in a DST gap forward by the gap
     * and takes the earlier offset in an overlap, so a repeated hour sends once.
     */
    public static Instant next(Instant after, int daysMask, LocalTime time, ZoneId zone) {
        LocalDate start = after.atZone(zone).toLocalDate();
        for (int i = 0; i <= 8; i++) {
            LocalDate day = start.plusDays(i);
            if ((daysMask & (1 << (day.getDayOfWeek().getValue() - 1))) == 0) continue;
            Instant candidate = ZonedDateTime.of(day, time, zone).toInstant();
            if (candidate.isAfter(after)) return candidate;
        }
        throw new IllegalArgumentException("Empty day mask");
    }
}
