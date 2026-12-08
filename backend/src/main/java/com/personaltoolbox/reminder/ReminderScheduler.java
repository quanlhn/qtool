package com.personaltoolbox.reminder;

import java.time.Clock;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

/** Job 15 s + frontend poll 30 s keeps in-web delivery under 60 s (FR-02-R04, research R6/R7). */
@Component
public class ReminderScheduler {
    private final ReminderRepository reminders;
    private final Clock clock;

    public ReminderScheduler(ReminderRepository reminders, Clock clock) {
        this.reminders = reminders;
        this.clock = clock;
    }

    @Scheduled(fixedDelayString = "${app.reminder.poll-ms}", initialDelayString = "${app.reminder.initial-delay-ms:1000}")
    @Transactional
    public int runDue() {
        return reminders.markDueAndNotify(clock.instant());
    }
}
