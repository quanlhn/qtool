package com.personaltoolbox.support;

import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import io.zonky.test.db.AutoConfigureEmbeddedDatabase;
import jakarta.servlet.http.Cookie;
import java.time.Clock;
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
@SpringBootTest(properties = {
    "app.jwt.secret=test-secret-test-secret-test-secret-0123",
    "app.reminder.poll-ms=3600000",
    "app.reminder.initial-delay-ms=3600000"})
@AutoConfigureMockMvc
@AutoConfigureEmbeddedDatabase(provider = AutoConfigureEmbeddedDatabase.DatabaseProvider.ZONKY)
@Import(ApiTestSupport.ClockConfig.class)
public abstract class ApiTestSupport {
    public static final String PASSWORD = "mat-khau-dai";

    @Autowired protected MockMvc mvc;
    @Autowired protected ObjectMapper json;
    @Autowired protected MutableClock clock;

    @TestConfiguration
    static class ClockConfig {
        @Bean @Primary
        MutableClock testClock() { return new MutableClock(); }
    }

    @AfterEach
    void resetClock() { clock.reset(); }

    /** A logged-in user; requests carry the session cookie and a matching CSRF cookie/header pair. */
    public record Session(Cookie cookie, String username, String userId) {}

    protected Session register() throws Exception {
        String username = "u" + UUID.randomUUID().toString().replace("-", "").substring(0, 12);
        MvcResult result = send(MockMvcRequestBuilders.post("/api/auth/register"), null, Map.of("username", username, "password", PASSWORD))
            .andExpect(status().isCreated()).andReturn();
        return new Session(result.getResponse().getCookie("PT_SESSION"), username, read(result).get("userId").asText());
    }

    protected ResultActions send(MockHttpServletRequestBuilder request, Session session, Object body) throws Exception {
        request.cookie(new Cookie("XSRF-TOKEN", "csrf-test")).header("X-XSRF-TOKEN", "csrf-test");
        if (session != null) request.cookie(session.cookie());
        if (body != null) request.contentType(MediaType.APPLICATION_JSON).content(json.writeValueAsString(body));
        return mvc.perform(request);
    }

    protected ResultActions get(String path, Session s) throws Exception { return send(MockMvcRequestBuilders.get(java.net.URI.create(path)), s, null); }
    protected ResultActions post(String path, Session s, Object body) throws Exception { return send(MockMvcRequestBuilders.post(java.net.URI.create(path)), s, body); }
    protected ResultActions put(String path, Session s, Object body) throws Exception { return send(MockMvcRequestBuilders.put(java.net.URI.create(path)), s, body); }
    protected ResultActions delete(String path, Session s) throws Exception { return send(MockMvcRequestBuilders.delete(java.net.URI.create(path)), s, null); }

    protected JsonNode read(MvcResult result) throws Exception {
        return json.readTree(result.getResponse().getContentAsByteArray());
    }

    protected JsonNode body(ResultActions actions) throws Exception {
        return read(actions.andReturn());
    }
}
