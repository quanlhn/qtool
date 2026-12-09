package com.personaltoolbox.channel;

import java.util.List;

/** Telegram Bot API port; tests swap in a fake (research R3/R7). */
public interface TelegramGateway {
    boolean configured();

    String botUsername();

    Delivery send(long chatId, String text);

    /** Pending bot updates from {@code offset}; empty on any error. */
    List<Update> updates(long offset);

    record Update(long updateId, Long chatId, String text) {}
}
