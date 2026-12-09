package com.personaltoolbox.daily;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import java.time.Instant;
import java.time.LocalTime;
import java.util.Arrays;
import java.util.List;
import java.util.UUID;

/** Daily digest settings of one account (FR-17-D01–D05). */
@Entity
@Table(name = "daily_digest")
public class DailyDigest {
    @Id
    @Column(name = "owner_id")
    private UUID ownerId;

    @Column(nullable = false)
    private boolean enabled;

    @Column(name = "include_news", nullable = false)
    private boolean includeNews;

    @Column(name = "include_weather", nullable = false)
    private boolean includeWeather;

    @Column(name = "include_calendar", nullable = false)
    private boolean includeCalendar;

    @Column(name = "include_today", nullable = false)
    private boolean includeToday;

    @Column(name = "news_language", nullable = false, length = 2)
    private String newsLanguage;

    @Column(name = "news_topics", nullable = false, length = 200)
    private String newsTopics;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 32)
    private City city;

    @Column(name = "days_of_week", nullable = false)
    private short daysOfWeek;

    @Column(name = "send_time", nullable = false)
    private LocalTime sendTime;

    @Column(name = "time_zone", nullable = false, length = 64)
    private String timeZone;

    @Column(name = "via_push", nullable = false)
    private boolean viaPush;

    @Column(name = "via_telegram", nullable = false)
    private boolean viaTelegram;

    @Column(name = "next_run_at")
    private Instant nextRunAt;

    @Column(name = "last_sent_at")
    private Instant lastSentAt;

    @Column(name = "updated_at", nullable = false)
    private Instant updatedAt;

    protected DailyDigest() {}

    /** Defaults for FR-17-D01: off, calendar + weather, every day 07:00. */
    static DailyDigest defaults(UUID owner, String timeZone, Instant now) {
        DailyDigest d = new DailyDigest();
        d.ownerId = owner;
        d.includeCalendar = true;
        d.includeWeather = true;
        d.newsLanguage = "vi";
        d.newsTopics = NewsTopic.LATEST.name();
        d.city = City.HA_NOI;
        d.daysOfWeek = DigestSchedule.EVERY_DAY;
        d.sendTime = LocalTime.of(7, 0);
        d.timeZone = timeZone;
        d.updatedAt = now;
        return d;
    }

    void apply(DailyDigestDtos.Valid v, Instant nextRunAt, Instant now) {
        this.enabled = v.enabled();
        this.includeNews = v.includeNews();
        this.includeWeather = v.includeWeather();
        this.includeCalendar = v.includeCalendar();
        this.includeToday = v.includeToday();
        this.newsLanguage = v.newsLanguage();
        this.newsTopics =
                String.join(",", v.newsTopics().stream().map(Enum::name).toList());
        this.city = v.city();
        this.daysOfWeek = (short) v.daysMask();
        this.sendTime = v.sendTime();
        this.timeZone = v.timeZone();
        this.viaPush = v.viaPush();
        this.viaTelegram = v.viaTelegram();
        this.nextRunAt = nextRunAt;
        this.updatedAt = now;
    }

    public UUID getOwnerId() {
        return ownerId;
    }

    public boolean isEnabled() {
        return enabled;
    }

    public boolean isIncludeNews() {
        return includeNews;
    }

    public boolean isIncludeWeather() {
        return includeWeather;
    }

    public boolean isIncludeCalendar() {
        return includeCalendar;
    }

    public boolean isIncludeToday() {
        return includeToday;
    }

    public String getNewsLanguage() {
        return newsLanguage;
    }

    public List<NewsTopic> getNewsTopics() {
        return newsTopics.isEmpty()
                ? List.of()
                : Arrays.stream(newsTopics.split(",")).map(NewsTopic::valueOf).toList();
    }

    public City getCity() {
        return city;
    }

    public int getDaysOfWeek() {
        return daysOfWeek;
    }

    public LocalTime getSendTime() {
        return sendTime;
    }

    public String getTimeZone() {
        return timeZone;
    }

    public boolean isViaPush() {
        return viaPush;
    }

    public boolean isViaTelegram() {
        return viaTelegram;
    }

    public Instant getNextRunAt() {
        return nextRunAt;
    }

    public Instant getLastSentAt() {
        return lastSentAt;
    }
}
