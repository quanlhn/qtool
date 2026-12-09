package com.personaltoolbox.channel;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.fasterxml.jackson.databind.JsonNode;
import com.personaltoolbox.support.ApiTestSupport;
import java.time.Instant;
import java.util.Map;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.springframework.boot.test.system.CapturedOutput;
import org.springframework.boot.test.system.OutputCaptureExtension;

/** US1/US3 — FR-COM-12, FR-COM-13, FR-COM-15, FR-02-R08 with fake Telegram/FCM; FR-COM-14 log check. */
@ExtendWith(OutputCaptureExtension.class)
class ChannelApiTests extends ApiTestSupport {
    private JsonNode settings(Session s) throws Exception {
        return body(get("/api/notification-settings", s).andExpect(status().isOk()));
    }

    @Test
    void telegramLinkCodeIsOneTimeAndExpires(CapturedOutput output) throws Exception {
        Session a = register();
        JsonNode initial = settings(a);
        assertThat(initial.at("/telegram/configured").asBoolean()).isTrue();
        assertThat(initial.at("/telegram/linked").asBoolean()).isFalse();
        assertThat(initial.at("/telegram/botUsername").asText()).isEqualTo("toolbox_test_bot");

        JsonNode link =
                body(post("/api/notification-settings/telegram/link", a, null).andExpect(status().isOk()));
        assertThat(link.get("url").asText()).startsWith("https://t.me/toolbox_test_bot?start=");
        String code =
                link.get("url").asText().substring(link.get("url").asText().indexOf("=") + 1);
        botReceives(501, "/start " + code);
        assertThat(telegram.to(501).get(0).text()).contains("Đã liên kết").contains(a.username());
        assertThat(settings(a).at("/telegram/linked").asBoolean()).isTrue();

        botReceives(502, "/start " + code); // already used
        assertThat(telegram.to(502).get(0).text()).contains("không hợp lệ");
        botReceives(503, "/start"); // no code
        assertThat(telegram.to(503).get(0).text()).contains("Cài đặt thông báo");

        Session b = register();
        clock.set(Instant.parse("2030-01-01T00:00:00Z"));
        String late = linkCode(b);
        clock.set(Instant.parse("2030-01-01T00:10:01Z"));
        botReceives(504, "/start " + late);
        assertThat(telegram.to(504).get(0).text()).contains("không hợp lệ");
        assertThat(settings(b).at("/telegram/linked").asBoolean()).isFalse();
        assertThat(output.getAll()).doesNotContain(code).doesNotContain(late).doesNotContain("Đã liên kết");
    }

    @Test
    void chatMovesToTheLatestAccountAndUnlinkStopsSending() throws Exception {
        Session a = register(), b = register();
        linkChannels(a, 601L, null);
        linkChannels(b, 601L, null);
        assertThat(settings(a).at("/telegram/linked").asBoolean()).isFalse();
        assertThat(settings(b).at("/telegram/linked").asBoolean()).isTrue();
        linkChannels(b, 601L, null); // relinking the same chat to the same account keeps it
        assertThat(settings(b).at("/telegram/linked").asBoolean()).isTrue();

        delete("/api/notification-settings/telegram", b).andExpect(status().isNoContent());
        assertThat(settings(b).at("/telegram/linked").asBoolean()).isFalse();
        JsonNode results = body(post("/api/notification-settings/test", b, null).andExpect(status().isOk()));
        assertThat(results.at("/results/0/status").asText()).isEqualTo("NOT_LINKED");
        assertThat(telegram.to(601)).hasSize(3); // only the three link confirmations
    }

    @Test
    void blockedBotUnlinksAndGoneTokenIsRemoved() throws Exception {
        Session a = register();
        linkChannels(a, 701L, "token-a1");
        post("/api/push/devices", a, Map.of("token", "token-a2")).andExpect(status().isNoContent());
        telegram.blocked.add(701L);
        push.gone.add("token-a1");
        JsonNode results = body(post("/api/notification-settings/test", a, null).andExpect(status().isOk()));
        assertThat(results.at("/results/0/channel").asText()).isEqualTo("TELEGRAM");
        assertThat(results.at("/results/0/status").asText()).isEqualTo("FAILED");
        assertThat(results.at("/results/1/status").asText()).isEqualTo("SENT");
        JsonNode after = settings(a);
        assertThat(after.at("/telegram/linked").asBoolean()).isFalse();
        assertThat(after.at("/push/deviceCount").asInt()).isEqualTo(1);
        assertThat(push.to("token-a2")).hasSize(1);
        assertThat(push.to("token-a2").get(0).text()).endsWith("|/settings/notifications");
    }

    @Test
    void reminderChannelsRequireLinkedChannels() throws Exception {
        Session a = register();
        put("/api/notification-settings", a, Map.of("reminderPush", true, "reminderTelegram", true))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.fieldErrors[*].field")
                        .value(org.hamcrest.Matchers.containsInAnyOrder("reminderPush", "reminderTelegram")));
        linkChannels(a, 801L, "token-801");
        put("/api/notification-settings", a, Map.of("reminderPush", true, "reminderTelegram", true))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.reminderPush").value(true))
                .andExpect(jsonPath("$.reminderTelegram").value(true));
        put("/api/notification-settings", a, Map.of("reminderPush", false, "reminderTelegram", false))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.reminderPush").value(false));
    }

    @Test
    void sameBrowserSwitchingAccountsMovesTheDeviceAndUnregisterIsOwnerOnly() throws Exception {
        Session a = register(), b = register();
        post("/api/push/devices", a, Map.of("token", "shared-browser")).andExpect(status().isNoContent());
        post("/api/push/devices", b, Map.of("token", "shared-browser")).andExpect(status().isNoContent());
        assertThat(settings(a).at("/push/deviceCount").asInt()).isZero();
        assertThat(settings(b).at("/push/deviceCount").asInt()).isEqualTo(1);
        post("/api/push/devices/unregister", a, Map.of("token", "shared-browser"))
                .andExpect(status().isNoContent());
        assertThat(settings(b).at("/push/deviceCount").asInt()).isEqualTo(1); // A cannot remove B's browser
        post("/api/push/devices/unregister", b, Map.of("token", "shared-browser"))
                .andExpect(status().isNoContent());
        assertThat(settings(b).at("/push/deviceCount").asInt()).isZero();
        post("/api/push/devices", b, Map.of("token", " "))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.fieldErrors[0].field").value("token"));
        post("/api/push/devices", b, Map.of("token", "x".repeat(513))).andExpect(status().isBadRequest());
    }

    @Test
    void unconfiguredChannelsAreReportedAndRefused() throws Exception {
        Session a = register();
        telegram.configured = false;
        push.configured = false;
        JsonNode s = settings(a);
        assertThat(s.at("/telegram/configured").asBoolean()).isFalse();
        assertThat(s.at("/push/configured").asBoolean()).isFalse();
        post("/api/notification-settings/telegram/link", a, null)
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.code").value("CHANNEL_NOT_CONFIGURED"));
        post("/api/push/devices", a, Map.of("token", "t")).andExpect(status().isConflict());
        get("/api/push/config", a)
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.configured").value(false))
                .andExpect(jsonPath("$.apiKey").doesNotExist());
        JsonNode results = body(post("/api/notification-settings/test", a, null).andExpect(status().isOk()));
        assertThat(results.at("/results/0/status").asText()).isEqualTo("NOT_CONFIGURED");
        assertThat(results.at("/results/1/status").asText()).isEqualTo("NOT_CONFIGURED");
        get("/api/notification-settings", null).andExpect(status().isUnauthorized());
    }
}
