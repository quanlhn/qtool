package com.personaltoolbox.channel;

import java.time.Instant;
import java.util.List;

public final class ChannelDtos {
    private ChannelDtos() {}

    public enum Channel {
        TELEGRAM,
        PUSH
    }

    public enum Status {
        SENT,
        FAILED,
        NOT_LINKED,
        NOT_CONFIGURED
    }

    public record ChannelResult(Channel channel, Status status) {}

    public record SendResults(List<ChannelResult> results) {}

    public record TelegramState(boolean configured, boolean linked, String botUsername) {}

    public record PushState(boolean configured, long deviceCount) {}

    public record SettingsView(
            boolean reminderPush, boolean reminderTelegram, TelegramState telegram, PushState push) {}

    public record SettingsInput(Boolean reminderPush, Boolean reminderTelegram) {}

    public record TelegramLink(String url, Instant expiresAt) {}

    /** Public Firebase web-app config; everything null when push is not configured. */
    public record PushConfig(
            boolean configured,
            String apiKey,
            String projectId,
            String messagingSenderId,
            String appId,
            String vapidKey) {}

    public record DeviceInput(String token) {}
}
