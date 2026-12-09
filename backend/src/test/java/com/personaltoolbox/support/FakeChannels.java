package com.personaltoolbox.support;

import com.personaltoolbox.channel.ChannelDtos;
import com.personaltoolbox.channel.Delivery;
import com.personaltoolbox.channel.PushGateway;
import com.personaltoolbox.channel.TelegramGateway;
import com.personaltoolbox.daily.CalendarSource;
import com.personaltoolbox.daily.City;
import com.personaltoolbox.daily.NewsSource;
import com.personaltoolbox.daily.NewsTopic;
import com.personaltoolbox.daily.WeatherSource;
import java.time.Instant;
import java.time.LocalDate;
import java.util.ArrayList;
import java.util.Collection;
import java.util.HashSet;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.Set;
import java.util.concurrent.CopyOnWriteArrayList;

/** In-memory stand-ins for Telegram, FCM, RSS, weather and the lunar calendar API (research R7). Shared by the whole test context. */
public final class FakeChannels {
    private FakeChannels() {}

    public record Sent(Object to, String text) {}

    public static class Telegram implements TelegramGateway {
        public volatile boolean configured = true;
        public final List<Sent> sent = new CopyOnWriteArrayList<>();
        public final List<Update> pending = new CopyOnWriteArrayList<>();
        public final Set<Long> blocked = new HashSet<>();

        @Override
        public boolean configured() {
            return configured;
        }

        @Override
        public String botUsername() {
            return "toolbox_test_bot";
        }

        @Override
        public Delivery send(long chatId, String text) {
            if (blocked.contains(chatId)) return Delivery.GONE;
            sent.add(new Sent(chatId, text));
            return Delivery.SENT;
        }

        @Override
        public List<Update> updates(long offset) {
            List<Update> out = new ArrayList<>(
                    pending.stream().filter(u -> u.updateId() >= offset).toList());
            pending.clear();
            return out;
        }

        public List<Sent> to(long chatId) {
            return sent.stream().filter(s -> s.to().equals(chatId)).toList();
        }
    }

    public static class Push implements PushGateway {
        public volatile boolean configured = true;
        public final List<Sent> sent = new CopyOnWriteArrayList<>();
        public final Set<String> gone = new HashSet<>();

        @Override
        public boolean configured() {
            return configured;
        }

        @Override
        public Delivery send(String token, Map<String, String> data) {
            if (gone.contains(token)) return Delivery.GONE;
            sent.add(new Sent(token, data.get("title") + "|" + data.get("body") + "|" + data.get("link")));
            return Delivery.SENT;
        }

        @Override
        public ChannelDtos.PushConfig webConfig() {
            return configured
                    ? new ChannelDtos.PushConfig(true, "web-key", "demo-project", "123", "1:123:web:abc", "vapid")
                    : new ChannelDtos.PushConfig(false, null, null, null, null, null);
        }

        public List<Sent> to(String token) {
            return sent.stream().filter(s -> s.to().equals(token)).toList();
        }
    }

    public static class News implements NewsSource {
        public volatile Optional<Article> next = Optional.of(
                new Article("Tin thử nghiệm", "https://example.com/a", Instant.parse("2030-01-01T00:00:00Z")));
        public volatile Collection<NewsTopic> lastTopics;

        @Override
        public Optional<Article> newest(String language, Collection<NewsTopic> topics) {
            lastTopics = topics;
            return next;
        }
    }

    public static class Weather implements WeatherSource {
        public volatile Optional<Forecast> next = Optional.of(new Forecast(61, 18.2, 24.6, 60));

        @Override
        public Optional<Forecast> today(City city) {
            return next;
        }
    }

    /** Empty by default, so digests use the local lunar algorithm unless a test sets a day. */
    public static class Calendar implements CalendarSource {
        public volatile Optional<Day> next = Optional.empty();

        @Override
        public Optional<Day> day(LocalDate date) {
            return next;
        }
    }

    public static void reset(Telegram t, Push p, News n, Weather w, Calendar c) {
        t.configured = true;
        t.sent.clear();
        t.pending.clear();
        t.blocked.clear();
        p.configured = true;
        p.sent.clear();
        p.gone.clear();
        n.next = new News().next;
        w.next = new Weather().next;
        c.next = Optional.empty();
    }
}
