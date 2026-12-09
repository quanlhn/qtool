package com.personaltoolbox.support;

import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import io.zonky.test.db.AutoConfigureEmbeddedDatabase;
import jakarta.servlet.http.Cookie;
import java.util.Map;
import java.util.UUID;
import org.junit.jupiter.api.AfterEach;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.context.TestConfiguration;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Import;
import org.springframework.context.annotation.Primary;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;
import org.springframework.test.web.servlet.ResultActions;
import org.springframework.test.web.servlet.request.MockHttpServletRequestBuilder;
import org.springframework.test.web.servlet.request.MockMvcRequestBuilders;

/** MockMvc against the real security chain, Flyway schema and embedded PostgreSQL (research R10). */
@SpringBootTest(
        properties = {
            "app.jwt.secret=test-secret-test-secret-test-secret-0123",
            "app.reminder.poll-ms=3600000",
            "app.reminder.initial-delay-ms=3600000",
            "app.telegram.poll-ms=3600000",
            "app.telegram.initial-delay-ms=3600000",
            "app.digest.poll-ms=3600000",
            "app.digest.initial-delay-ms=3600000"
        })
@AutoConfigureMockMvc
@AutoConfigureEmbeddedDatabase(provider = AutoConfigureEmbeddedDatabase.DatabaseProvider.ZONKY)
@Import(ApiTestSupport.ClockConfig.class)
public abstract class ApiTestSupport {
    public static final String PASSWORD = "mat-khau-dai";

    @Autowired
    protected MockMvc mvc;

    @Autowired
    protected ObjectMapper json;

    @Autowired
    protected MutableClock clock;

    @TestConfiguration
    static class ClockConfig {
        @Bean
        @Primary
        MutableClock testClock() {
            return new MutableClock();
        }

        @Bean
        @Primary
        FakeChannels.Telegram fakeTelegram() {
            return new FakeChannels.Telegram();
        }

        @Bean
        @Primary
        FakeChannels.Push fakePush() {
            return new FakeChannels.Push();
        }

        @Bean
        @Primary
        FakeChannels.News fakeNews() {
            return new FakeChannels.News();
        }

        @Bean
        @Primary
        FakeChannels.Weather fakeWeather() {
            return new FakeChannels.Weather();
        }

        @Bean
        @Primary
        FakeChannels.Calendar fakeCalendar() {
            return new FakeChannels.Calendar();
        }
    }

    @Autowired
    protected FakeChannels.Telegram telegram;

    @Autowired
    protected FakeChannels.Push push;

    @Autowired
    protected FakeChannels.News news;

    @Autowired
    protected FakeChannels.Weather weather;

    @Autowired
    protected FakeChannels.Calendar calendar;

    @AfterEach
    void resetClock() {
        clock.reset();
        FakeChannels.reset(telegram, push, news, weather, calendar);
    }

    /** A logged-in user; requests carry the session cookie and a matching CSRF cookie/header pair. */
    public record Session(Cookie cookie, String username, String userId) {}

    protected Session register() throws Exception {
        String username = "u" + UUID.randomUUID().toString().replace("-", "").substring(0, 12);
        MvcResult result = send(
                        MockMvcRequestBuilders.post("/api/auth/register"),
                        null,
                        Map.of("username", username, "password", PASSWORD))
                .andExpect(status().isCreated())
                .andReturn();
        return new Session(
                result.getResponse().getCookie("PT_SESSION"),
                username,
                read(result).get("userId").asText());
    }

    protected ResultActions send(MockHttpServletRequestBuilder request, Session session, Object body) throws Exception {
        request.cookie(new Cookie("XSRF-TOKEN", "csrf-test")).header("X-XSRF-TOKEN", "csrf-test");
        if (session != null) request.cookie(session.cookie());
        if (body != null) request.contentType(MediaType.APPLICATION_JSON).content(json.writeValueAsString(body));
        return mvc.perform(request);
    }

    protected ResultActions get(String path, Session s) throws Exception {
        return send(MockMvcRequestBuilders.get(java.net.URI.create(path)), s, null);
    }

    protected ResultActions post(String path, Session s, Object body) throws Exception {
        return send(MockMvcRequestBuilders.post(java.net.URI.create(path)), s, body);
    }

    protected ResultActions put(String path, Session s, Object body) throws Exception {
        return send(MockMvcRequestBuilders.put(java.net.URI.create(path)), s, body);
    }

    protected ResultActions delete(String path, Session s) throws Exception {
        return send(MockMvcRequestBuilders.delete(java.net.URI.create(path)), s, null);
    }

    @Autowired
    protected com.personaltoolbox.channel.TelegramPoller telegramPoller;

    private static final java.util.concurrent.atomic.AtomicLong UPDATE_IDS =
            new java.util.concurrent.atomic.AtomicLong(1);

    /** Simulates the user sending a message to the bot and the poller picking it up. */
    protected void botReceives(long chatId, String text) {
        telegram.pending.add(
                new com.personaltoolbox.channel.TelegramGateway.Update(UPDATE_IDS.getAndIncrement(), chatId, text));
        telegramPoller.poll();
    }

    protected String linkCode(Session s) throws Exception {
        String url = body(post("/api/notification-settings/telegram/link", s, null)
                        .andExpect(status().isOk()))
                .get("url")
                .asText();
        return url.substring(url.indexOf("?start=") + 7);
    }

    /** Links Telegram chat {@code chatId} and registers push token {@code token} (null = skip) for the session. */
    protected void linkChannels(Session s, Long chatId, String token) throws Exception {
        if (chatId != null) botReceives(chatId, "/start " + linkCode(s));
        if (token != null) post("/api/push/devices", s, Map.of("token", token)).andExpect(status().isNoContent());
    }

    protected JsonNode read(MvcResult result) throws Exception {
        return json.readTree(result.getResponse().getContentAsByteArray());
    }

    protected JsonNode body(ResultActions actions) throws Exception {
        return read(actions.andReturn());
    }
}
