package com.personaltoolbox.daily;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.fasterxml.jackson.databind.JsonNode;
import com.personaltoolbox.support.ApiTestSupport;
import java.time.Duration;
import java.time.Instant;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import org.hamcrest.Matchers;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;

/** US2 — FR-17-D01–D06, C01, N01, W01, T01, F01; SC-003 with a pinned clock and fake sources. */
class DailyDigestApiTests extends ApiTestSupport {
    @Autowired
    private DailyDigestScheduler scheduler;

    private Map<String, Object> input(boolean enabled, List<Integer> days, String time) {
        Map<String, Object> m = new HashMap<>();
        m.put("enabled", enabled);
        m.put("includeNews", true);
        m.put("includeWeather", true);
        m.put("includeCalendar", true);
        m.put("includeToday", true);
        m.put("newsLanguage", "vi");
        m.put("newsTopics", List.of("WORLD", "TECHNOLOGY"));
        m.put("city", "HA_NOI");
        m.put("daysOfWeek", days);
        m.put("sendTime", time);
        m.put("timeZone", "Asia/Ho_Chi_Minh");
        m.put("viaPush", false);
        m.put("viaTelegram", true);
        return m;
    }

    @Test
    void defaultsAndValidation() throws Exception {
        Session a = register();
        get("/api/daily-info?timeZone=Asia/Ho_Chi_Minh", a)
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.enabled").value(false))
                .andExpect(jsonPath("$.includeCalendar").value(true))
                .andExpect(jsonPath("$.includeWeather").value(true))
                .andExpect(jsonPath("$.includeNews").value(false))
                .andExpect(jsonPath("$.daysOfWeek.length()").value(7))
                .andExpect(jsonPath("$.sendTime").value("07:00"))
                .andExpect(jsonPath("$.timeZone").value("Asia/Ho_Chi_Minh"))
                .andExpect(jsonPath("$.nextRunAt").doesNotExist());
        get("/api/daily-info", null).andExpect(status().isUnauthorized());

        Map<String, Object> bad = input(true, List.of(), "7:00");
        bad.put("includeNews", false);
        bad.put("includeWeather", false);
        bad.put("includeCalendar", false);
        bad.put("includeToday", false);
        bad.put("newsTopics", List.of("WORLD", "HEALTH", "SPORTS", "SCIENCE"));
        bad.put("timeZone", "Mars/Base");
        bad.put("city", "PARIS");
        put("/api/daily-info", a, bad)
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.fieldErrors[*].field")
                        .value(Matchers.containsInAnyOrder(
                                "sections",
                                "newsTopics",
                                "city",
                                "daysOfWeek",
                                "sendTime",
                                "timeZone",
                                "viaTelegram")));
        // Disabled settings can be saved without a linked channel.
        put("/api/daily-info", a, input(false, List.of(1), "06:30"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.sendTime").value("06:30"))
                .andExpect(jsonPath("$.nextRunAt").doesNotExist());
    }

    @Test
    void weekdaysSendFiveDigestsInSevenDaysExactlyOnce() throws Exception {
        Session a = register();
        linkChannels(a, 1001L, null);
        clock.set(Instant.parse("2030-03-03T12:00:00Z")); // Sunday 19:00 in Ho Chi Minh City
        put("/api/daily-info", a, input(true, List.of(1, 2, 3, 4, 5), "07:00"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.nextRunAt").value("2030-03-04T00:00:00Z"));
        int before = telegram.to(1001).size();
        for (Instant t = Instant.parse("2030-03-03T12:00:00Z");
                t.isBefore(Instant.parse("2030-03-10T12:00:00Z"));
                t = t.plus(Duration.ofMinutes(30))) {
            clock.set(t);
            scheduler.runDue();
            scheduler.runDue();
        }
        List<String> digests = telegram
                .to(1001)
                .subList(before, telegram.to(1001).size())
                .stream()
                .map(s -> s.text())
                .toList();
        assertThat(digests).hasSize(5);
        assertThat(digests.get(0)).startsWith("Thông tin hàng ngày – Thứ Hai, 04/03/2030");
        assertThat(digests.get(4)).startsWith("Thông tin hàng ngày – Thứ Sáu, 08/03/2030");
        get("/api/daily-info", a)
                .andExpect(jsonPath("$.lastSentAt").value("2030-03-08T00:00:00Z"))
                .andExpect(jsonPath("$.nextRunAt").value("2030-03-11T00:00:00Z"));
    }

    @Test
    void lateRunsCatchUpWithinAnHourOnly() throws Exception {
        Session a = register();
        linkChannels(a, 1101L, null);
        clock.set(Instant.parse("2030-03-03T12:00:00Z"));
        put("/api/daily-info", a, input(true, List.of(1, 2, 3, 4, 5, 6, 7), "07:00"))
                .andExpect(status().isOk());
        int before = telegram.to(1101).size();
        clock.set(Instant.parse("2030-03-04T00:30:00Z")); // server back 30 minutes late
        scheduler.runDue();
        assertThat(telegram.to(1101)).hasSize(before + 1);
        clock.set(Instant.parse("2030-03-05T01:30:00Z")); // 90 minutes late: skipped
        scheduler.runDue();
        assertThat(telegram.to(1101)).hasSize(before + 1);
        get("/api/daily-info", a).andExpect(jsonPath("$.nextRunAt").value("2030-03-06T00:00:00Z"));
        put("/api/daily-info", a, input(false, List.of(1, 2, 3, 4, 5, 6, 7), "07:00"))
                .andExpect(status().isOk());
        clock.set(Instant.parse("2030-03-06T00:00:30Z"));
        scheduler.runDue();
        assertThat(telegram.to(1101)).hasSize(before + 1); // disabled: nothing
    }

    @Test
    void runIsSkippedWhenTheChosenChannelWasUnlinked() throws Exception {
        Session a = register();
        linkChannels(a, 1151L, "digest-other-channel"); // push stays linked but is not chosen
        clock.set(Instant.parse("2030-03-03T12:00:00Z"));
        put("/api/daily-info", a, input(true, List.of(1, 2, 3, 4, 5, 6, 7), "07:00"))
                .andExpect(status().isOk());
        delete("/api/notification-settings/telegram", a).andExpect(status().isNoContent());
        int before = telegram.to(1151).size();
        clock.set(Instant.parse("2030-03-04T00:00:30Z"));
        scheduler.runDue();
        assertThat(telegram.to(1151)).hasSize(before);
        assertThat(push.to("digest-other-channel")).isEmpty();
        get("/api/daily-info", a)
                .andExpect(jsonPath("$.lastSentAt").doesNotExist())
                .andExpect(jsonPath("$.nextRunAt").value("2030-03-05T00:00:00Z"));
    }

    @Test
    void sendNowComposesAllSectionsWithoutChangingTheSchedule() throws Exception {
        Session a = register();
        linkChannels(a, 1201L, "digest-browser");
        clock.set(Instant.parse("2026-02-17T01:00:00Z")); // 08:00 Tết Bính Ngọ in Ho Chi Minh City
        Map<String, Object> in = input(true, List.of(1, 2, 3, 4, 5, 6, 7), "07:00");
        in.put("viaPush", true);
        String next = body(put("/api/daily-info", a, in).andExpect(status().isOk()))
                .get("nextRunAt")
                .asText();
        post(
                        "/api/reminders",
                        a,
                        Map.of(
                                "title",
                                "Chúc Tết",
                                "content",
                                "nội dung nhắc",
                                "localDueAt",
                                "2026-02-17T20:00",
                                "timeZone",
                                "Asia/Ho_Chi_Minh"))
                .andExpect(status().isCreated());
        post("/api/notes", a, Map.of("title", "Danh sách quà", "content", "nội dung ghi chú riêng"))
                .andExpect(status().isCreated());

        JsonNode sent = body(post("/api/daily-info/send-now", a, null).andExpect(status().isOk()));
        String text = sent.get("text").asText();
        assertThat(text)
                .startsWith("Thông tin hàng ngày – Thứ Ba, 17/02/2026")
                .contains("Âm lịch: Mùng 1/1 năm Bính Ngọ")
                .contains("tháng Canh Dần, năm Bính Ngọ")
                .contains("Giờ hoàng đạo: ")
                .contains("Ngũ hành: ")
                .contains("Ngày kỵ: Không")
                .contains("Thời tiết Hà Nội\nMưa nhẹ, 18–25°C, khả năng mưa 60%")
                .contains("Tin thử nghiệm\nhttps://example.com/a")
                .contains("- 20:00 Chúc Tết")
                .contains("- Danh sách quà")
                .doesNotContain("nội dung nhắc")
                .doesNotContain("nội dung ghi chú riêng");
        assertThat(news.lastTopics).extracting(Enum::name).containsExactly("WORLD", "TECHNOLOGY");
        assertThat(sent.at("/results/0/channel").asText()).isEqualTo("TELEGRAM");
        assertThat(sent.at("/results/0/status").asText()).isEqualTo("SENT");
        assertThat(sent.at("/results/1/status").asText()).isEqualTo("SENT");
        assertThat(push.to("digest-browser").get(0).text())
                .startsWith("Thông tin hàng ngày – 17/02|Âm lịch Mùng 1/1 năm Bính Ngọ")
                .endsWith("|/tools/daily-info");
        get("/api/daily-info", a)
                .andExpect(jsonPath("$.nextRunAt").value(next))
                .andExpect(jsonPath("$.lastSentAt").doesNotExist());

        news.next = Optional.empty();
        weather.next = Optional.empty();
        String degraded =
                body(post("/api/daily-info/send-now", a, null)).get("text").asText();
        assertThat(degraded)
                .contains("Thời tiết Hà Nội\nchưa lấy được")
                .contains("📰 Tin tức\nchưa lấy được")
                .contains("Âm lịch:");

        calendar.next = Optional.of(new CalendarSource.Day(
                1,
                1,
                "Nhâm Tuất",
                "Canh Dần",
                "Bính Ngọ",
                "Tư Mệnh",
                null,
                "Tốt",
                "Thành",
                "Thất hỏa Trư",
                "Đại Hải Thủy",
                List.of("Dần (3h–5h)", "Thìn (7h–9h)"),
                List.of("Khai Trương"),
                List.of("Du Lịch"),
                "Tây",
                "Bắc",
                List.of("Dần"),
                List.of("Tý"),
                "Tết Nguyên đán",
                "LIUGEMS · liu.com.vn"));
        String liu = body(post("/api/daily-info/send-now", a, null)).get("text").asText();
        assertThat(liu)
                .contains("Âm lịch: Mùng 1/1 năm Bính Ngọ\nNgày lễ: Tết Nguyên đán")
                .contains("Ngày hoàng đạo (Tư Mệnh) – Tốt\nTrực Thành, sao Thất hỏa Trư")
                .contains("Giờ hoàng đạo: Dần (3h–5h), Thìn (7h–9h)")
                .contains("Nên làm: Khai Trương\nNên tránh: Du Lịch")
                .contains("Hướng hỷ thần: Tây, hướng xung: Bắc")
                .contains("Nguồn: LIUGEMS · liu.com.vn");
    }

    @Test
    void settingsAreOwnerScoped() throws Exception {
        Session a = register(), b = register();
        put("/api/daily-info", a, input(false, List.of(3), "05:15")).andExpect(status().isOk());
        get("/api/daily-info", b).andExpect(jsonPath("$.sendTime").value("07:00"));
        get("/api/daily-info", a).andExpect(jsonPath("$.sendTime").value("05:15"));
    }
}
