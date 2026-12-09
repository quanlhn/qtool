package com.personaltoolbox.reminder;

import java.time.Clock;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;
import org.springframework.transaction.support.TransactionTemplate;

/**
 * Job 15 s + frontend poll 30 s keeps in-web delivery under 60 s (FR-02-R04, research R6/R7).
 * Notifications commit first, then external channels are sent outside the transaction (FR-02-R09, 006 research R4).
 */
@Component
public class ReminderScheduler {
    private final ReminderRepository reminders;
    private final ReminderDelivery delivery;
    private final TransactionTemplate tx;
    private final Clock clock;

    public ReminderScheduler(
            ReminderRepository reminders, ReminderDelivery delivery, TransactionTemplate tx, Clock clock) {
        this.reminders = reminders;
        this.delivery = delivery;
        this.tx = tx;
        this.clock = clock;
    }

    @Scheduled(
            fixedDelayString = "${app.reminder.poll-ms}",
            initialDelayString = "${app.reminder.initial-delay-ms:1000}")
    public synchronized int runDue() {
        Integer created = tx.execute(status -> reminders.markDueAndNotify(clock.instant()));
        delivery.dispatch();
        return created == null ? 0 : created;
    }
}
