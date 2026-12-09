package com.personaltoolbox.channel;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import java.time.Instant;
import java.util.UUID;

/** Reminder channels + Telegram link of one account (FR-02-R08, FR-COM-12). */
@Entity
@Table(name = "notification_settings")
public class NotificationSettings {
    @Id
    @Column(name = "owner_id")
    private UUID ownerId;

    @Column(name = "reminder_push", nullable = false)
    private boolean reminderPush;

    @Column(name = "reminder_telegram", nullable = false)
    private boolean reminderTelegram;

    @Column(name = "telegram_chat_id")
    private Long telegramChatId;

    @Column(name = "telegram_link_code", length = 64)
    private String telegramLinkCode;

    @Column(name = "telegram_link_expires_at")
    private Instant telegramLinkExpiresAt;

    @Column(name = "updated_at", nullable = false)
    private Instant updatedAt;

    protected NotificationSettings() {}

    public NotificationSettings(UUID ownerId, Instant now) {
        this.ownerId = ownerId;
        this.updatedAt = now;
    }

    void channels(boolean push, boolean telegram, Instant now) {
        this.reminderPush = push;
        this.reminderTelegram = telegram;
        this.updatedAt = now;
    }

    void pendingLink(String code, Instant expiresAt, Instant now) {
        this.telegramLinkCode = code;
        this.telegramLinkExpiresAt = expiresAt;
        this.updatedAt = now;
    }

    void linkTelegram(long chatId, Instant now) {
        this.telegramChatId = chatId;
        this.telegramLinkCode = null;
        this.telegramLinkExpiresAt = null;
        this.updatedAt = now;
    }

    void unlinkTelegram(Instant now) {
        this.telegramChatId = null;
        this.telegramLinkCode = null;
        this.telegramLinkExpiresAt = null;
        this.updatedAt = now;
    }

    public UUID getOwnerId() {
        return ownerId;
    }

    public boolean isReminderPush() {
        return reminderPush;
    }

    public boolean isReminderTelegram() {
        return reminderTelegram;
    }

    public Long getTelegramChatId() {
        return telegramChatId;
    }

    public Instant getTelegramLinkExpiresAt() {
        return telegramLinkExpiresAt;
    }
}
