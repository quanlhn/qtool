package com.personaltoolbox.reminder;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import java.time.Instant;
import java.time.LocalDateTime;
import java.util.UUID;

@Entity
@Table(name = "reminder")
public class Reminder {
    @Id
    private UUID id;

    @Column(name = "owner_id", nullable = false)
    private UUID ownerId;

    @Column(nullable = false, length = 200)
    private String title;

    @Column(nullable = false, length = 2000)
    private String content;

    @Column(name = "local_due_at", nullable = false)
    private LocalDateTime localDueAt;

    @Column(name = "time_zone", nullable = false, length = 64)
    private String timeZone;

    @Column(name = "due_at", nullable = false)
    private Instant dueAt;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 16)
    private ReminderStatus status;

    @Column(name = "schedule_version", nullable = false)
    private int scheduleVersion;

    @Column(name = "completed_at")
    private Instant completedAt;

    @Column(name = "created_at", nullable = false)
    private Instant createdAt;

    @Column(name = "updated_at", nullable = false)
    private Instant updatedAt;

    protected Reminder() {}

    public Reminder(UUID id, UUID ownerId, Instant now) {
        this.id = id;
        this.ownerId = ownerId;
        this.createdAt = now;
        this.status = ReminderStatus.PENDING;
    }

    void edit(String title, String content, Instant now) {
        this.title = title;
        this.content = content;
        this.updatedAt = now;
    }

    /** New schedule replaces the old one: only this version can notify (FR-02-R06). */
    void reschedule(LocalDateTime localDueAt, String timeZone, Instant dueAt, boolean isNew) {
        this.localDueAt = localDueAt;
        this.timeZone = timeZone;
        this.dueAt = dueAt;
        this.status = ReminderStatus.PENDING;
        this.completedAt = null;
        if (!isNew) this.scheduleVersion++;
    }

    void complete(Instant now) {
        if (status == ReminderStatus.COMPLETED) return;
        this.status = ReminderStatus.COMPLETED;
        this.completedAt = now;
        this.updatedAt = now;
    }

    public UUID getId() {
        return id;
    }

    public String getTitle() {
        return title;
    }

    public String getContent() {
        return content;
    }

    public LocalDateTime getLocalDueAt() {
        return localDueAt;
    }

    public String getTimeZone() {
        return timeZone;
    }

    public Instant getDueAt() {
        return dueAt;
    }

    public ReminderStatus getStatus() {
        return status;
    }

    public int getScheduleVersion() {
        return scheduleVersion;
    }

    public Instant getCompletedAt() {
        return completedAt;
    }
}
