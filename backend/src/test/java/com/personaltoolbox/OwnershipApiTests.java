package com.personaltoolbox;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.fasterxml.jackson.databind.JsonNode;
import com.personaltoolbox.reminder.ReminderScheduler;
import com.personaltoolbox.support.ApiTestSupport;
import java.nio.charset.StandardCharsets;
import java.time.Instant;
import java.util.Base64;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.system.CapturedOutput;
import org.springframework.boot.test.system.OutputCaptureExtension;

/** FR-COM-08 (constitution III): B cannot read or change A's data through the API; FR-COM-09: no secrets in logs. */
@ExtendWith(OutputCaptureExtension.class)
class OwnershipApiTests extends ApiTestSupport {
    @Autowired
    private ReminderScheduler scheduler;

    @Test
    void otherAccountsDataBehavesAsNotFound(CapturedOutput output) throws Exception {
        String sentinel = "SENTINEL-" + UUID.randomUUID();
        Session a = register();
        Session b = register();

        String note = "/api/notes/"
                + body(post("/api/notes", a, Map.of("title", "A", "content", sentinel)))
                        .get("id")
                        .asText();
        get(note, b).andExpect(status().isNotFound());
        put(note, b, Map.of("title", "B", "content", "x", "version", 0)).andExpect(status().isNotFound());
        delete(note, b).andExpect(status().isNotFound());
        get("/api/notes?q=" + sentinel, b).andExpect(jsonPath("$.length()").value(0));
        get(note, a)
                .andExpect(jsonPath("$.content").value(sentinel))
                .andExpect(jsonPath("$.version").value(0));

        clock.set(Instant.parse("2030-01-01T00:00:00Z"));
        JsonNode reminder = body(post(
                "/api/reminders",
                a,
                Map.of("title", sentinel, "content", "", "localDueAt", "2030-01-01T09:00", "timeZone", "UTC")));
        String r = "/api/reminders/" + reminder.get("id").asText();
        get(r, b).andExpect(status().isNotFound());
        put(r, b, Map.of("title", "B", "content", "", "localDueAt", "2030-01-02T09:00", "timeZone", "UTC"))
                .andExpect(status().isNotFound());
        post(r + "/complete", b, null).andExpect(status().isNotFound());
        delete(r, b).andExpect(status().isNotFound());
        get("/api/reminders", b).andExpect(jsonPath("$.length()").value(0));
        clock.set(Instant.parse("2030-01-01T10:00:00Z"));
        scheduler.runDue();
        String notification =
                body(get("/api/notifications", a)).get("items").get(0).get("id").asText();
        get("/api/notifications", b)
                .andExpect(jsonPath("$.unreadCount").value(0))
                .andExpect(jsonPath("$.items.length()").value(0));
        post("/api/notifications/" + notification + "/read", b, null).andExpect(status().isNotFound());
        post("/api/notifications/read-all", b, null).andExpect(status().isNoContent());
        get("/api/notifications", a).andExpect(jsonPath("$.unreadCount").value(1));
        get(r, a).andExpect(jsonPath("$.status").value("DUE"));

        String c = "/api/svg-collections/" + UUID.randomUUID();
        put(c, a, Map.of("name", "A")).andExpect(status().isCreated());
        byte[] svg = ("<svg xmlns=\"http://www.w3.org/2000/svg\"><desc>" + sentinel + "</desc></svg>")
                .getBytes(StandardCharsets.UTF_8);
        Map<String, Object> upload = Map.of(
                "name",
                "a.svg",
                "sizeBytes",
                svg.length,
                "sha256",
                com.personaltoolbox.svg.SvgSyncApiTests.sha(svg),
                "contentBase64",
                Base64.getEncoder().encodeToString(svg));
        put(c + "/items/a1", a, upload).andExpect(status().isCreated());
        post(c + "/commit", a, Map.of("name", "A", "itemIds", List.of("a1"))).andExpect(status().isOk());
        get(c, b).andExpect(status().isNotFound());
        put(c, b, Map.of("name", "B")).andExpect(status().isNotFound());
        get(c + "/items", b).andExpect(status().isNotFound());
        get(c + "/items/a1/content", b).andExpect(status().isNotFound());
        put(c + "/items/a2", b, upload).andExpect(status().isNotFound());
        post(c + "/commit", b, Map.of("name", "B", "itemIds", List.of("a1"))).andExpect(status().isNotFound());
        get("/api/svg-collections", b).andExpect(jsonPath("$.length()").value(0));
        get(c, a)
                .andExpect(jsonPath("$.name").value("A"))
                .andExpect(jsonPath("$.itemCount").value(1));

        assertThat(output.getAll())
                .doesNotContain(sentinel)
                .doesNotContain(PASSWORD)
                .doesNotContain(a.cookie().getValue());
    }
}
