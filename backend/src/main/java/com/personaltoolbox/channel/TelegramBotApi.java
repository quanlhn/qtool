package com.personaltoolbox.channel;

import com.fasterxml.jackson.databind.JsonNode;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.MediaType;
import org.springframework.http.client.SimpleClientHttpRequestFactory;
import org.springframework.stereotype.Component;
import org.springframework.web.client.HttpClientErrorException;
import org.springframework.web.client.RestClient;
import org.springframework.web.client.RestClientException;

/**
 * Telegram Bot API over HTTPS. The bot token is part of every request URL, so errors are logged
 * by status/type only, never with the exception message (FR-COM-14).
 */
@Component
class TelegramBotApi implements TelegramGateway {
    private static final Logger log = LoggerFactory.getLogger(TelegramBotApi.class);

    private final String token;
    private final String username;
    private final RestClient http;

    TelegramBotApi(
            @Value("${app.telegram.bot-token:}") String token,
            @Value("${app.telegram.bot-username:}") String username,
            @Value("${app.telegram.api-url:https://api.telegram.org}") String apiUrl,
            RestClient.Builder builder) {
        this.token = token == null ? "" : token.strip();
        this.username = username == null ? "" : username.strip().replaceFirst("^@", "");
        var timeouts = new SimpleClientHttpRequestFactory();
        timeouts.setConnectTimeout(5_000);
        timeouts.setReadTimeout(10_000);
        this.http = builder.baseUrl(apiUrl).requestFactory(timeouts).build();
        if (!configured()) log.info("Telegram is not configured (TELEGRAM_BOT_TOKEN / TELEGRAM_BOT_USERNAME).");
    }

    @Override
    public boolean configured() {
        return !token.isEmpty() && !username.isEmpty();
    }

    @Override
    public String botUsername() {
        return username;
    }

    @Override
    public Delivery send(long chatId, String text) {
        try {
            http.post()
                    .uri("/bot{token}/sendMessage", token)
                    .contentType(MediaType.APPLICATION_JSON)
                    .body(Map.of("chat_id", chatId, "text", text))
                    .retrieve()
                    .toBodilessEntity();
            return Delivery.SENT;
        } catch (HttpClientErrorException e) {
            // 403: user blocked the bot; 400 "chat not found": chat deleted.
            boolean gone = e.getStatusCode().value() == 403
                    || e.getResponseBodyAsString().contains("chat not found");
            log.warn("Telegram sendMessage rejected: HTTP {}", e.getStatusCode().value());
            return gone ? Delivery.GONE : Delivery.FAILED;
        } catch (RestClientException e) {
            log.warn("Telegram sendMessage failed: {}", e.getClass().getSimpleName());
            return Delivery.FAILED;
        }
    }

    @Override
    public List<Update> updates(long offset) {
        try {
            JsonNode body = http.get()
                    .uri(
                            "/bot{token}/getUpdates?offset={offset}&timeout=0&allowed_updates=[\"message\"]",
                            token,
                            offset)
                    .retrieve()
                    .body(JsonNode.class);
            List<Update> updates = new ArrayList<>();
            if (body != null)
                for (JsonNode u : body.path("result")) {
                    JsonNode message = u.path("message");
                    Long chat = message.path("chat").has("id")
                            ? message.path("chat").path("id").asLong()
                            : null;
                    updates.add(new Update(
                            u.path("update_id").asLong(),
                            chat,
                            message.path("text").asText("")));
                }
            return updates;
        } catch (RestClientException e) {
            log.warn("Telegram getUpdates failed: {}", e.getClass().getSimpleName());
            return List.of();
        }
    }
}
