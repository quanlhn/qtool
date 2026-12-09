package com.personaltoolbox.reminder;

import java.time.Instant;
import java.util.List;
import java.util.Optional;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;

public interface ReminderRepository extends JpaRepository<Reminder, UUID> {
    Optional<Reminder> findByIdAndOwnerId(UUID id, UUID ownerId);

    List<Reminder> findByOwnerIdOrderByDueAtAsc(UUID ownerId);

    long countByOwnerId(UUID ownerId);

    /** Unfinished reminders due in [from, to) for the daily digest (FR-17-T01). */
    @Query(
            "select r from Reminder r where r.ownerId = :ownerId and r.status <> com.personaltoolbox.reminder.ReminderStatus.COMPLETED "
                    + "and r.dueAt >= :from and r.dueAt < :to order by r.dueAt")
    List<Reminder> dueBetween(UUID ownerId, Instant from, Instant to);

    /**
     * Marks due reminders and creates exactly one notification per (reminder, schedule_version) in one statement.
     * The unique constraint keeps it idempotent across reruns, restarts and parallel instances (FR-02-R03, research R6).
     */
    @Modifying
    @Query(
            nativeQuery = true,
            value =
                    """
        WITH due AS (
            UPDATE reminder SET status = 'DUE', updated_at = :now
            WHERE status = 'PENDING' AND due_at <= :now
            RETURNING id, owner_id, schedule_version)
        INSERT INTO notification (id, owner_id, reminder_id, schedule_version, created_at, delivery_pending)
        SELECT gen_random_uuid(), owner_id, id, schedule_version, :now, true FROM due
        ON CONFLICT (reminder_id, schedule_version) DO NOTHING""")
    int markDueAndNotify(Instant now);
}
