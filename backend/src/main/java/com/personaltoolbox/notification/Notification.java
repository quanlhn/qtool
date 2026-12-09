package com.personaltoolbox.notification;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import java.time.Instant;
import java.util.UUID;

/** Rows are created only by ReminderRepository.markDueAndNotify. */
@Entity
@Table(name = "notification")
public class Notification {
    @Id
    private UUID id;

    @Column(name = "owner_id", nullable = false)
    private UUID ownerId;

    @Column(name = "reminder_id", nullable = false)
    private UUID reminderId;

    @Column(name = "schedule_version", nullable = false)
    private int scheduleVersion;

    @Column(name = "created_at", nullable = false)
    private Instant createdAt;

    @Column(name = "read_at")
    private Instant readAt;

    protected Notification() {}

    void markRead(Instant now) {
        if (readAt == null) readAt = now;
    }
}
