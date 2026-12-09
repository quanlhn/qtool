package com.personaltoolbox.daily;

import com.personaltoolbox.channel.ChannelDtos.ChannelResult;
import java.time.Instant;
import java.time.LocalTime;
import java.util.List;

public final class DailyDigestDtos {
    private DailyDigestDtos() {}

    public record Settings(
            boolean enabled,
            boolean includeNews,
            boolean includeWeather,
            boolean includeCalendar,
            boolean includeToday,
            String newsLanguage,
            List<NewsTopic> newsTopics,
            City city,
            List<Integer> daysOfWeek,
            String sendTime,
            String timeZone,
            boolean viaPush,
            boolean viaTelegram,
            Instant nextRunAt,
            Instant lastSentAt) {}

    /** Raw input: strings so that bad values become field errors instead of 400 without a field. */
    public record Input(
            Boolean enabled,
            Boolean includeNews,
            Boolean includeWeather,
            Boolean includeCalendar,
            Boolean includeToday,
            String newsLanguage,
            List<String> newsTopics,
            String city,
            List<Integer> daysOfWeek,
            String sendTime,
            String timeZone,
            Boolean viaPush,
            Boolean viaTelegram) {}

    record Valid(
            boolean enabled,
            boolean includeNews,
            boolean includeWeather,
            boolean includeCalendar,
            boolean includeToday,
            String newsLanguage,
            List<NewsTopic> newsTopics,
            City city,
            int daysMask,
            LocalTime sendTime,
            String timeZone,
            boolean viaPush,
            boolean viaTelegram) {}

    public record SendNow(String text, List<ChannelResult> results) {}
}
