package com.personaltoolbox.channel;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;

/**
 * Reads bot updates by polling (no public webhook URL needed, research R3). Single instance assumed:
 * the offset lives in memory, so after a restart Telegram re-delivers unconfirmed updates and an already
 * used code simply gets the "invalid code" reply.
 */
@Component
public class TelegramPoller {
    private static final Logger log = LoggerFactory.getLogger(TelegramPoller.class);

    private final TelegramGateway telegram;
    private final ChannelSettingsService channels;
    private long offset;

    TelegramPoller(TelegramGateway telegram, ChannelSettingsService channels) {
        this.telegram = telegram;
        this.channels = channels;
    }

    @Scheduled(
            fixedDelayString = "${app.telegram.poll-ms}",
            initialDelayString = "${app.telegram.initial-delay-ms:2000}")
    public synchronized void poll() {
        if (!telegram.configured()) return;
        for (TelegramGateway.Update update : telegram.updates(offset)) {
            offset = Math.max(offset, update.updateId() + 1);
            if (update.chatId() == null || !update.text().startsWith("/start")) continue;
            String arg = update.text().length() > 6 && update.text().charAt(6) == ' '
                    ? update.text().substring(7).strip()
                    : "";
            if (!update.text().equals("/start") && arg.isEmpty()) continue; // e.g. "/startx"
            try {
                telegram.send(update.chatId(), channels.handleStart(update.chatId(), arg));
            } catch (RuntimeException e) {
                log.warn("Telegram /start handling failed: {}", e.getClass().getSimpleName());
            }
        }
    }
}
