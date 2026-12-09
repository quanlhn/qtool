package com.personaltoolbox.reminder;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.fasterxml.jackson.databind.JsonNode;
import com.personaltoolbox.support.ApiTestSupport;
import java.time.Instant;
import java.util.Map;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;

/** US3 — FR-02-R01–R07 with a pinned clock and the job run by hand. */
class ReminderApiTests extends ApiTestSupport {
    private static final Instant NOW = Instant.parse("2030-03-01T00:00:00Z");

    @Autowired
    private ReminderScheduler scheduler;

    @BeforeEach
    void pin() {
        clock.set(NOW);
    }

    private Map<String, Object> input(String title, String local, String zone) {
        return Map.of("title", title, "content", "", "localDueAt", local, "timeZone", zone);
    }

    private JsonNode create(Session s, String title, String local) throws Exception {
        return body(post("/api/reminders", s, input(title, local, "Asia/Ho_Chi_Minh"))
                .andExpect(status().isCreated()));
    }

    private JsonNode inbox(Session s) throws Exception {
        return body(get("/api/notifications", s).andExpect(status().isOk()));
    }

    @Test
    void storesUtcWithOriginalZoneAndListsByDueTime() throws Exception {
        Session a = register();
        create(a, "Sau", "2030-03-02T09:00");
        JsonNode first = create(a, "Trước", "2030-03-01T09:00");
        assertThat(first.get("dueAt").asText()).isEqualTo("2030-03-01T02:00:00Z");
        assertThat(first.get("localDueAt").asText()).isEqualTo("2030-03-01T09:00");
        assertThat(first.get("status").asText()).isEqualTo("PENDING");
        get("/api/reminders", a)
                .andExpect(jsonPath("$[0].title").value("Trước"))
                .andExpect(jsonPath("$[1].title").value("Sau"));
    }

    @Test
    void rejectsPastNonexistentAndInvalidInput() throws Exception {
        Session a = register();
        post("/api/reminders", a, input("Quá khứ", "2030-03-01T06:59", "Asia/Ho_Chi_Minh"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.fieldErrors[0].field").value("localDueAt"));
        // 2030-03-10 02:30 does not exist in New York (DST gap).
        post("/api/reminders", a, input("Gap", "2030-03-10T02:30", "America/New_York"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.fieldErrors[0].field").value("localDueAt"));
        post("/api/reminders", a, input("", "2030-02-30T10:00", "Mars/Base"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.fieldErrors[*].field")
                        .value(org.hamcrest.Matchers.containsInAnyOrder("title", "timeZone", "localDueAt")));
        // Repeated hour at DST end takes the earlier offset (EDT, -04:00).
        JsonNode repeated = body(post("/api/reminders", a, input("Lặp", "2030-11-03T01:30", "America/New_York"))
                .andExpect(status().isCreated()));
        assertThat(repeated.get("dueAt").asText()).isEqualTo("2030-11-03T05:30:00Z");
    }

    @Test
    void dueReminderCreatesExactlyOneNotificationEvenIfJobRunsAgain() throws Exception {
        Session a = register();
        JsonNode r = create(a, "Gọi điện", "2030-03-01T09:00");
        scheduler.runDue();
        assertThat(inbox(a).get("unreadCount").asInt()).isZero();
        clock.set(Instant.parse("2030-03-01T02:10:00Z")); // reopened at 09:10 local
        scheduler.runDue();
        scheduler.runDue();
        JsonNode inbox = inbox(a);
        assertThat(inbox.get("unreadCount").asInt()).isEqualTo(1);
        assertThat(inbox.get("items").get(0).get("reminderId").asText())
                .isEqualTo(r.get("id").asText());
        assertThat(inbox.get("items").get(0).get("reminderTitle").asText()).isEqualTo("Gọi điện");
        get("/api/reminders/" + r.get("id").asText(), a)
                .andExpect(jsonPath("$.status").value("DUE"));
    }

    @Test
    void completedOrDeletedBeforeDueNeverNotifies() throws Exception {
        Session a = register();
        JsonNode done = create(a, "Xong", "2030-03-01T09:00");
        JsonNode gone = create(a, "Xóa", "2030-03-01T09:00");
        post("/api/reminders/" + done.get("id").asText() + "/complete", a, null)
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("COMPLETED"))
                .andExpect(jsonPath("$.completedAt").exists());
        delete("/api/reminders/" + gone.get("id").asText(), a).andExpect(status().isNoContent());
        clock.set(Instant.parse("2030-03-02T00:00:00Z"));
        scheduler.runDue();
        assertThat(inbox(a).get("unreadCount").asInt()).isZero();
        get("/api/reminders/" + gone.get("id").asText(), a).andExpect(status().isNotFound());
    }

    @Test
    void reschedulingReplacesOldScheduleAndDueReminderCanFireAgain() throws Exception {
        Session a = register();
        JsonNode r = create(a, "Họp", "2030-03-01T09:00");
        String path = "/api/reminders/" + r.get("id").asText();
        put(path, a, input("Họp", "2030-03-01T10:00", "Asia/Ho_Chi_Minh"))
                .andExpect(jsonPath("$.scheduleVersion").value(1));
        clock.set(Instant.parse("2030-03-01T02:30:00Z")); // past the old 09:00, before the new 10:00
        scheduler.runDue();
        assertThat(inbox(a).get("unreadCount").asInt()).isZero();
        clock.set(Instant.parse("2030-03-01T03:00:00Z"));
        scheduler.runDue();
        assertThat(inbox(a).get("unreadCount").asInt()).isEqualTo(1);
        // Editing only the title keeps status and schedule.
        put(path, a, input("Họp lớn", "2030-03-01T10:00", "Asia/Ho_Chi_Minh"))
                .andExpect(jsonPath("$.status").value("DUE"))
                .andExpect(jsonPath("$.scheduleVersion").value(1));
        put(path, a, input("Họp lớn", "2030-03-01T11:00", "Asia/Ho_Chi_Minh"))
                .andExpect(jsonPath("$.status").value("PENDING"))
                .andExpect(jsonPath("$.scheduleVersion").value(2));
        clock.set(Instant.parse("2030-03-01T04:00:00Z"));
        scheduler.runDue();
        assertThat(inbox(a).get("unreadCount").asInt()).isEqualTo(2);
    }

    @Test
    void notificationsMarkReadOneOrAllAndListNewestFifty() throws Exception {
        Session a = register();
        for (int i = 0; i < 52; i++) create(a, "N" + i, "2030-03-01T09:00");
        clock.set(Instant.parse("2030-03-01T03:00:00Z"));
        scheduler.runDue();
        JsonNode inbox = inbox(a);
        assertThat(inbox.get("unreadCount").asInt()).isEqualTo(52);
        assertThat(inbox.get("items").size()).isEqualTo(50);
        String id = inbox.get("items").get(0).get("id").asText();
        post("/api/notifications/" + id + "/read", a, null).andExpect(status().isNoContent());
        assertThat(inbox(a).get("unreadCount").asInt()).isEqualTo(51);
        post("/api/notifications/read-all", a, null).andExpect(status().isNoContent());
        assertThat(inbox(a).get("unreadCount").asInt()).isZero();
        assertThat(inbox(a).get("items").get(0).get("read").asBoolean()).isTrue();
    }
}
