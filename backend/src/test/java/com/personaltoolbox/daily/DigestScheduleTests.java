package com.personaltoolbox.daily;

import static org.assertj.core.api.Assertions.assertThat;

import java.time.Instant;
import java.time.LocalTime;
import java.time.ZoneId;
import org.junit.jupiter.api.Test;

/** FR-17-D03/D05 next-run rules. */
class DigestScheduleTests {
    private static final ZoneId HCM = ZoneId.of("Asia/Ho_Chi_Minh");
    private static final int WEEKDAYS = 0b001_1111;

    @Test
    void weekdaysSkipTheWeekendAndTodayIfPassed() {
        // Friday 2030-03-08 07:00 local already passed at 08:00 → Monday 2030-03-11 07:00.
        assertThat(DigestSchedule.next(Instant.parse("2030-03-08T01:00:00Z"), WEEKDAYS, LocalTime.of(7, 0), HCM))
                .isEqualTo(Instant.parse("2030-03-11T00:00:00Z"));
        // Same moment as the scheduled time is not "after": next day.
        assertThat(DigestSchedule.next(
                        Instant.parse("2030-03-04T00:00:00Z"), DigestSchedule.EVERY_DAY, LocalTime.of(7, 0), HCM))
                .isEqualTo(Instant.parse("2030-03-05T00:00:00Z"));
    }

    @Test
    void dstGapMovesForwardAndOverlapSendsOnce() {
        ZoneId ny = ZoneId.of("America/New_York");
        // 2030-03-10 02:30 does not exist in New York → 03:30 EDT.
        assertThat(DigestSchedule.next(
                        Instant.parse("2030-03-10T05:00:00Z"), DigestSchedule.EVERY_DAY, LocalTime.of(2, 30), ny))
                .isEqualTo(Instant.parse("2030-03-10T07:30:00Z"));
        // 2030-11-03 01:30 happens twice → earlier offset (EDT), then the next day.
        Instant first = DigestSchedule.next(
                Instant.parse("2030-11-03T04:00:00Z"), DigestSchedule.EVERY_DAY, LocalTime.of(1, 30), ny);
        assertThat(first).isEqualTo(Instant.parse("2030-11-03T05:30:00Z"));
        assertThat(DigestSchedule.next(first, DigestSchedule.EVERY_DAY, LocalTime.of(1, 30), ny))
                .isEqualTo(Instant.parse("2030-11-04T06:30:00Z"));
    }
}
