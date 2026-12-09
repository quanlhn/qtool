package com.personaltoolbox.channel;

import java.util.List;
import java.util.Optional;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.transaction.annotation.Transactional;

interface NotificationSettingsRepository extends JpaRepository<NotificationSettings, UUID> {
    Optional<NotificationSettings> findByTelegramLinkCode(String code);

    /** A chat belongs to one account: drop it from any other account (and on 403 from Telegram). */
    @Transactional
    @Modifying(flushAutomatically = true)
    @Query("update NotificationSettings s set s.telegramChatId = null where s.telegramChatId = :chatId")
    int unlinkChat(Long chatId);

    @Transactional
    @Modifying(flushAutomatically = true)
    @Query(
            "update NotificationSettings s set s.telegramChatId = null where s.telegramChatId = :chatId and s.ownerId <> :owner")
    int unlinkChatFromOthers(Long chatId, UUID owner);
}

interface PushDeviceRepository extends JpaRepository<PushDevice, UUID> {
    Optional<PushDevice> findByToken(String token);

    List<PushDevice> findByOwnerId(UUID ownerId);

    long countByOwnerId(UUID ownerId);

    @Transactional
    long deleteByOwnerIdAndToken(UUID ownerId, String token);

    @Transactional
    long deleteByToken(String token);
}
