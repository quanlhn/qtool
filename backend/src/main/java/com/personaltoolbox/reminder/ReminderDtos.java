package com.personaltoolbox.reminder;

import java.time.Instant;
import java.time.format.DateTimeFormatter;
import java.time.format.ResolverStyle;
import java.util.UUID;

public final class ReminderDtos {
    private ReminderDtos() {}

    static final DateTimeFormatter LOCAL_MINUTE =
            DateTimeFormatter.ofPattern("uuuu-MM-dd'T'HH:mm").withResolverStyle(ResolverStyle.STRICT);

    public record ReminderInput(String title, String content, String localDueAt, String timeZone) {}

    public record ReminderView(
            UUID id,
            String title,
            String content,
            String localDueAt,
            String timeZone,
            Instant dueAt,
            ReminderStatus status,
            int scheduleVersion,
            Instant completedAt) {
        static ReminderView of(Reminder r) {
            return new ReminderView(
                    r.getId(),
                    r.getTitle(),
                    r.getContent(),
                    LOCAL_MINUTE.format(r.getLocalDueAt()),
                    r.getTimeZone(),
                    r.getDueAt(),
                    r.getStatus(),
                    r.getScheduleVersion(),
                    r.getCompletedAt());
        }
    }
}
