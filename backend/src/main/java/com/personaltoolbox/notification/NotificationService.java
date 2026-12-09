package com.personaltoolbox.notification;

import com.personaltoolbox.common.ApiException;
import java.time.Clock;
import java.util.UUID;
import org.springframework.data.domain.PageRequest;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/** FR-02-R07 in-web inbox. */
@Service
public class NotificationService {
    static final int NEWEST = 50;

    private final NotificationRepository notifications;
    private final Clock clock;

    public NotificationService(NotificationRepository notifications, Clock clock) {
        this.notifications = notifications;
        this.clock = clock;
    }

    @Transactional(readOnly = true)
    public NotificationDtos.NotificationInbox inbox(UUID owner) {
        return new NotificationDtos.NotificationInbox(
                notifications.countByOwnerIdAndReadAtIsNull(owner),
                notifications.newest(owner, PageRequest.of(0, NEWEST)));
    }

    @Transactional
    public void markRead(UUID owner, UUID id) {
        notifications
                .findByIdAndOwnerId(id, owner)
                .orElseThrow(ApiException::notFound)
                .markRead(clock.instant());
    }

    @Transactional
    public void markAllRead(UUID owner) {
        notifications.markAllRead(owner, clock.instant());
    }
}
