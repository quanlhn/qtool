package com.personaltoolbox.notification;

import java.time.Instant;
import java.util.List;
import java.util.Optional;
import java.util.UUID;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;

public interface NotificationRepository extends JpaRepository<Notification, UUID> {
    Optional<Notification> findByIdAndOwnerId(UUID id, UUID ownerId);

    long countByOwnerIdAndReadAtIsNull(UUID ownerId);

    @Query(
            """
        select new com.personaltoolbox.notification.NotificationDtos$NotificationItem(
            n.id, r.id, r.title, r.dueAt, r.timeZone, n.createdAt, n.readAt)
        from Notification n join com.personaltoolbox.reminder.Reminder r on r.id = n.reminderId
        where n.ownerId = :ownerId order by n.createdAt desc""")
    List<NotificationDtos.NotificationItem> newest(UUID ownerId, Pageable page);

    @Modifying
    @Query("update Notification n set n.readAt = :now where n.ownerId = :ownerId and n.readAt is null")
    int markAllRead(UUID ownerId, Instant now);
}
