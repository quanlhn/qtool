package com.personaltoolbox.reminder;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.fasterxml.jackson.databind.JsonNode;
import com.personaltoolbox.support.ApiTestSupport;
import java.time.Instant;
import java.util.Map;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;

/** US1/AC6 — FR-02-R09, SC-001: one in-web notification plus at most one message per chosen channel. */
class ReminderDeliveryTests extends ApiTestSupport {
    private static final Instant NOW = Instant.parse("2030-03-01T00:00:00Z");

    @Autowired
    private ReminderScheduler scheduler;

    @BeforeEach
    void pin() {
        clock.set(NOW);
    }

    private JsonNode create(Session s, String title) throws Exception {
        return body(post(
                        "/api/reminders",
                        s,
                        Map.of(
                                "title",
                                title,
                                "content",
                                "bí mật",
                                "localDueAt",
                                "2030-03-01T09:00",
                                "timeZone",
                                "Asia/Ho_Chi_Minh"))
                .andExpect(status().isCreated()));
    }

    @Test
    void bothChannelsSendOnceEvenWhenTheJobRunsAgain() throws Exception {
        Session a = register();
        linkChannels(a, 901L, "a-browser-1");
        post("/api/push/devices", a, Map.of("token", "a-browser-2")).andExpect(status().isNoContent());
        put("/api/notification-settings", a, Map.of("reminderPush", true, "reminderTelegram", true))
                .andExpect(status().isOk());
        JsonNode r = create(a, "Gọi điện");
        JsonNode done = create(a, "Đã xong");
        JsonNode gone = create(a, "Đã xóa");
        post("/api/reminders/" + done.get("id").asText() + "/complete", a, null).andExpect(status().isOk());
        delete("/api/reminders/" + gone.get("id").asText(), a).andExpect(status().isNoContent());
        int confirmations = telegram.to(901).size();

        clock.set(Instant.parse("2030-03-01T02:00:30Z"));
        scheduler.runDue();
        scheduler.runDue();
        scheduler.runDue();
        assertThat(telegram.to(901)).hasSize(confirmations + 1);
        String text = telegram.to(901).get(confirmations).text();
        assertThat(text)
                .contains("Gọi điện")
                .contains("01/03/2030 09:00 (Asia/Ho_Chi_Minh)")
                .doesNotContain("bí mật");
        assertThat(push.to("a-browser-1")).hasSize(1);
        assertThat(push.to("a-browser-2")).hasSize(1);
        assertThat(push.to("a-browser-1").get(0).text())
                .endsWith("|/tools/reminders/" + r.get("id").asText());
        assertThat(body(get("/api/notifications", a)).get("unreadCount").asInt())
                .isEqualTo(1);
    }

    @Test
    void webOnlyByDefaultAndOtherAccountsUnaffected() throws Exception {
        Session a = register(), b = register();
        linkChannels(a, 911L, "a-only");
        linkChannels(b, 912L, "b-only");
        put("/api/notification-settings", b, Map.of("reminderPush", true, "reminderTelegram", true))
                .andExpect(status().isOk());
        create(a, "Chỉ trong web");
        clock.set(Instant.parse("2030-03-01T03:00:00Z"));
        scheduler.runDue();
        assertThat(telegram.to(911)).hasSize(1); // link confirmation only
        assertThat(push.to("a-only")).isEmpty();
        assertThat(telegram.to(912)).hasSize(1);
        assertThat(push.to("b-only")).isEmpty();
        assertThat(body(get("/api/notifications", a)).get("unreadCount").asInt())
                .isEqualTo(1);
    }
}
