package com.personaltoolbox.channel;

import com.google.auth.oauth2.GoogleCredentials;
import com.google.auth.oauth2.ServiceAccountCredentials;
import java.io.IOException;
import java.io.InputStream;
import java.nio.file.Files;
import java.nio.file.Path;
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

/** FCM HTTP v1 with a service-account OAuth2 token (research R1). Credentials stay on the server (constitution). */
@Component
class FcmPushApi implements PushGateway {
    private static final Logger log = LoggerFactory.getLogger(FcmPushApi.class);
    private static final String SCOPE = "https://www.googleapis.com/auth/firebase.messaging";

    private final GoogleCredentials credentials;
    private final String projectId;
    private final ChannelDtos.PushConfig web;
    private final RestClient http;

    FcmPushApi(
            @Value("${app.firebase.credentials:}") String credentialsPath,
            @Value("${app.firebase.web-api-key:}") String apiKey,
            @Value("${app.firebase.web-app-id:}") String appId,
            @Value("${app.firebase.web-sender-id:}") String senderId,
            @Value("${app.firebase.vapid-key:}") String vapidKey,
            RestClient.Builder builder) {
        GoogleCredentials creds = null;
        String project = "";
        if (credentialsPath != null && !credentialsPath.isBlank()) {
            try (InputStream in = Files.newInputStream(Path.of(credentialsPath.strip()))) {
                ServiceAccountCredentials account = ServiceAccountCredentials.fromStream(in);
                creds = account.createScoped(List.of(SCOPE));
                project = account.getProjectId() == null ? "" : account.getProjectId();
            } catch (IOException | RuntimeException e) {
                log.error(
                        "FIREBASE_CREDENTIALS could not be read: {}",
                        e.getClass().getSimpleName());
            }
        }
        this.credentials = creds;
        this.projectId = project;
        boolean ok = creds != null && !project.isEmpty() && notBlank(apiKey, appId, senderId, vapidKey);
        this.web = ok
                ? new ChannelDtos.PushConfig(
                        true, apiKey.strip(), project, senderId.strip(), appId.strip(), vapidKey.strip())
                : new ChannelDtos.PushConfig(false, null, null, null, null, null);
        var timeouts = new SimpleClientHttpRequestFactory();
        timeouts.setConnectTimeout(5_000);
        timeouts.setReadTimeout(10_000);
        this.http = builder.baseUrl("https://fcm.googleapis.com")
                .requestFactory(timeouts)
                .build();
        if (!ok)
            log.info("Firebase push is not configured (FIREBASE_CREDENTIALS and FIREBASE_WEB_* / FIREBASE_VAPID_KEY).");
    }

    private static boolean notBlank(String... values) {
        for (String v : values) if (v == null || v.isBlank()) return false;
        return true;
    }

    @Override
    public boolean configured() {
        return web.configured();
    }

    @Override
    public ChannelDtos.PushConfig webConfig() {
        return web;
    }

    @Override
    public Delivery send(String token, Map<String, String> data) {
        if (!configured()) return Delivery.FAILED;
        try {
            credentials.refreshIfExpired();
            String bearer = credentials.getAccessToken().getTokenValue();
            Map<String, Object> message = Map.of(
                    "message",
                    Map.of(
                            "token",
                            token,
                            "webpush",
                            Map.of("data", data, "headers", Map.of("Urgency", "high", "TTL", "86400"))));
            http.post()
                    .uri("/v1/projects/{project}/messages:send", projectId)
                    .header("Authorization", "Bearer " + bearer)
                    .contentType(MediaType.APPLICATION_JSON)
                    .body(message)
                    .retrieve()
                    .toBodilessEntity();
            return Delivery.SENT;
        } catch (HttpClientErrorException e) {
            // UNREGISTERED (404) or a malformed registration token (400) → stop sending to it.
            int status = e.getStatusCode().value();
            boolean gone = status == 404
                    || (status == 400 && e.getResponseBodyAsString().contains("registration token"));
            log.warn("FCM send rejected: HTTP {}", status);
            return gone ? Delivery.GONE : Delivery.FAILED;
        } catch (IOException | RestClientException e) {
            log.warn("FCM send failed: {}", e.getClass().getSimpleName());
            return Delivery.FAILED;
        }
    }
}
