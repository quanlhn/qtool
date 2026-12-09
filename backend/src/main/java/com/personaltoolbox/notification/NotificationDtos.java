package com.personaltoolbox.notification;

import java.time.Instant;
import java.util.List;
import java.util.UUID;

public final class NotificationDtos {
    private NotificationDtos() {}

    public record NotificationItem(
            UUID id,
            UUID reminderId,
            String reminderTitle,
            Instant dueAt,
            String timeZone,
            Instant createdAt,
            boolean read) {
        public NotificationItem(
                UUID id,
                UUID reminderId,
                String reminderTitle,
                Instant dueAt,
                String timeZone,
                Instant createdAt,
                Instant readAt) {
            this(id, reminderId, reminderTitle, dueAt, timeZone, createdAt, readAt != null);
        }
    }

    public record NotificationInbox(long unreadCount, List<NotificationItem> items) {}
}
