package com.personaltoolbox.channel;

import com.personaltoolbox.channel.ChannelDtos.Channel;
import com.personaltoolbox.channel.ChannelDtos.ChannelResult;
import com.personaltoolbox.channel.ChannelDtos.Status;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.UUID;
import org.springframework.stereotype.Component;

/**
 * Sends to one account's linked channels and drops links the provider reports as gone (FR-COM-12/13).
 * Called outside transactions: each send is attempted once, no retry (FR-02-R09).
 */
@Component
public class ChannelSender {
    static final int TELEGRAM_MAX = 4000;

    private final TelegramGateway telegram;
    private final PushGateway push;
    private final NotificationSettingsRepository settings;
    private final PushDeviceRepository devices;

    ChannelSender(
            TelegramGateway telegram,
            PushGateway push,
            NotificationSettingsRepository settings,
            PushDeviceRepository devices) {
        this.telegram = telegram;
        this.push = push;
        this.settings = settings;
        this.devices = devices;
    }

    public Optional<NotificationSettings> settings(UUID owner) {
        return settings.findById(owner);
    }

    public boolean telegramReady(UUID owner) {
        return telegram.configured()
                && settings(owner).map(s -> s.getTelegramChatId() != null).orElse(false);
    }

    public boolean pushReady(UUID owner) {
        return push.configured() && devices.countByOwnerId(owner) > 0;
    }

    public ChannelResult telegram(UUID owner, String text) {
        if (!telegram.configured()) return new ChannelResult(Channel.TELEGRAM, Status.NOT_CONFIGURED);
        Long chat = settings(owner).map(NotificationSettings::getTelegramChatId).orElse(null);
        if (chat == null) return new ChannelResult(Channel.TELEGRAM, Status.NOT_LINKED);
        String body = text.length() > TELEGRAM_MAX ? text.substring(0, TELEGRAM_MAX - 1) + "…" : text;
        Delivery result = telegram.send(chat, body);
        if (result == Delivery.GONE) settings.unlinkChat(chat);
        return new ChannelResult(Channel.TELEGRAM, result == Delivery.SENT ? Status.SENT : Status.FAILED);
    }

    /** One message per browser; SENT when at least one browser accepted it. */
    public ChannelResult push(UUID owner, String title, String body, String link) {
        if (!push.configured()) return new ChannelResult(Channel.PUSH, Status.NOT_CONFIGURED);
        List<PushDevice> targets = devices.findByOwnerId(owner);
        if (targets.isEmpty()) return new ChannelResult(Channel.PUSH, Status.NOT_LINKED);
        Map<String, String> data = Map.of("title", title, "body", body, "link", link);
        boolean any = false;
        for (PushDevice device : targets) {
            Delivery result = push.send(device.getToken(), data);
            if (result == Delivery.GONE) devices.deleteByToken(device.getToken());
            any |= result == Delivery.SENT;
        }
        return new ChannelResult(Channel.PUSH, any ? Status.SENT : Status.FAILED);
    }
}
