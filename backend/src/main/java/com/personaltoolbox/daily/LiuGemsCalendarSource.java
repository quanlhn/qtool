package com.personaltoolbox.daily;

import com.fasterxml.jackson.databind.JsonNode;
import java.time.LocalDate;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.concurrent.ConcurrentHashMap;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.client.SimpleClientHttpRequestFactory;
import org.springframework.stereotype.Component;
import org.springframework.web.client.RestClient;

/** LIUGEMS lịch vạn niên `GET {url}/{yyyy-MM-dd}`, no API key; only the date is sent. */
@Component
class LiuGemsCalendarSource implements CalendarSource {
    private static final Logger log = LoggerFactory.getLogger(LiuGemsCalendarSource.class);

    private final String url;
    private final RestClient http;
    // shortcut: in-memory cache for a single instance; use a shared cache if the API runs on several instances.
    private final Map<LocalDate, Day> cache = new ConcurrentHashMap<>();

    LiuGemsCalendarSource(
            @Value("${app.daily.calendar-url:https://liu.com.vn/api/ngay}") String url, RestClient.Builder builder) {
        this.url = url;
        var timeouts = new SimpleClientHttpRequestFactory();
        timeouts.setConnectTimeout(5_000);
        timeouts.setReadTimeout(5_000);
        // liu.com.vn answers 403 to the JDK's default "Java/<version>" User-Agent.
        this.http = builder.requestFactory(timeouts)
                .defaultHeader("User-Agent", "PersonalToolbox/1.0")
                .build();
    }

    @Override
    public Optional<Day> day(LocalDate date) {
        Day hit = cache.get(date);
        if (hit != null) {
            log.debug("Calendar {} served from cache", date);
            return Optional.of(hit); // a past or present day's info never changes
        }
        try {
            JsonNode body = http.get().uri(url + "/{date}", date.toString()).retrieve().body(JsonNode.class);
            log.debug("Calendar {} response: {}", date, body); // public calendar data, no user content
            Optional<Day> day = parse(body);
            if (day.isEmpty()) log.warn("Calendar {} response has an unexpected shape, using local calendar", date);
            day.ifPresent(d -> {
                if (cache.size() > 31) cache.clear();
                cache.put(date, d);
            });
            return day;
        } catch (Exception e) {
            log.warn("Calendar fetch failed: {}: {}", e.getClass().getSimpleName(), e.getMessage());
            return Optional.empty();
        }
    }

    static Optional<Day> parse(JsonNode b) {
        if (b == null
                || !b.path("am_lich").path("ngay").isInt()
                || !b.path("can_chi").has("ngay")) return Optional.empty();
        List<String> hours = new ArrayList<>();
        b.path("gio_hoang_dao")
                .forEach(h -> hours.add(
                        h.path("chi").asText() + " (" + h.path("khung").asText() + ")"));
        return Optional.of(new Day(
                b.path("am_lich").path("ngay").asInt(),
                b.path("am_lich").path("thang").asInt(),
                text(b.path("can_chi").path("ngay")),
                text(b.path("can_chi").path("thang")),
                text(b.path("can_chi").path("nam")),
                text(b.path("hoang_dao")),
                text(b.path("hac_dao")),
                text(b.path("danh_gia")),
                text(b.path("truc")),
                text(b.path("sao_28")),
                text(b.path("nap_am")),
                hours,
                texts(b.path("viec_nen_lam")),
                texts(b.path("viec_nen_tranh")),
                text(b.path("huong").path("hy")),
                text(b.path("huong").path("xung")),
                texts(b.path("tuoi_hop")),
                texts(b.path("tuoi_ky")),
                text(b.path("ngay_le")),
                text(b.path("ban_quyen"))));
    }

    private static String text(JsonNode n) {
        return n.isTextual() && !n.asText().isBlank() ? n.asText().strip() : null;
    }

    private static List<String> texts(JsonNode n) {
        List<String> out = new ArrayList<>();
        n.forEach(i -> {
            if (text(i) != null) out.add(text(i));
        });
        return out;
    }
}
