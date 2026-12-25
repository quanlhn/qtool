package com.personaltoolbox.auth;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.personaltoolbox.support.ApiTestSupport;
import jakarta.servlet.http.Cookie;
import java.time.Instant;
import java.util.List;
import java.util.Map;
import java.util.TreeSet;
import java.util.UUID;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Qualifier;
import org.springframework.http.HttpMethod;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MvcResult;
import org.springframework.test.web.servlet.request.MockHttpServletRequestBuilder;
import org.springframework.test.web.servlet.request.MockMvcRequestBuilders;
import org.springframework.web.servlet.mvc.method.annotation.RequestMappingHandlerMapping;

/** US1 — FR-01-A01–A03, A05, A06. */
class AuthApiTests extends ApiTestSupport {
    @Autowired
    @Qualifier("requestMappingHandlerMapping")
    private RequestMappingHandlerMapping mappings;

    @Test
    void registerStartsSessionWithHttpOnlyCookieAndNoTokenInBody() throws Exception {
        MvcResult result = post(
                        "/api/auth/register",
                        null,
                        Map.of("username", "  An.Nguyen" + System.nanoTime() % 100000, "password", PASSWORD))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.username").value(org.hamcrest.Matchers.startsWith("an.nguyen")))
                .andExpect(jsonPath("$.password").doesNotExist())
                .andExpect(jsonPath("$.token").doesNotExist())
                .andReturn();
        String setCookie = result.getResponse().getHeaders("Set-Cookie").stream()
                .filter(h -> h.startsWith("PT_SESSION="))
                .findFirst()
                .orElseThrow();
        assertThat(setCookie).contains("HttpOnly", "SameSite=Lax", "Path=/", "Max-Age=");
        assertThat(result.getResponse().getHeader("Cache-Control")).contains("no-store");
    }

    @Test
    void usernameIsUniqueIgnoringCase() throws Exception {
        Session a = register();
        post("/api/auth/register", null, Map.of("username", a.username().toUpperCase(), "password", PASSWORD))
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.code").value("USERNAME_TAKEN"))
                .andExpect(jsonPath("$.fieldErrors[0].field").value("username"));
    }

    @Test
    void validatesUsernameAndPasswordBytes() throws Exception {
        post("/api/auth/register", null, Map.of("username", "ab", "password", "1234567"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.code").value("VALIDATION_FAILED"))
                .andExpect(jsonPath("$.fieldErrors[*].field")
                        .value(org.hamcrest.Matchers.containsInAnyOrder("username", "password")));
        // 25 × 3-byte characters = 75 bytes > 72 (FR-01-A01: no silent truncation).
        post(
                        "/api/auth/register",
                        null,
                        Map.of("username", "valid.user" + System.nanoTime() % 1000, "password", "ạ".repeat(25)))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.fieldErrors[0].field").value("password"));
    }

    @Test
    void wrongUsernameAndWrongPasswordGetTheSameError() throws Exception {
        Session a = register();
        String unknown = body(post("/api/auth/login", null, Map.of("username", "khong.ton.tai", "password", PASSWORD))
                        .andExpect(status().isUnauthorized()))
                .toString();
        String wrong = body(post("/api/auth/login", null, Map.of("username", a.username(), "password", "sai-mat-khau"))
                        .andExpect(status().isUnauthorized()))
                .toString();
        assertThat(unknown).isEqualTo(wrong).contains("INVALID_CREDENTIALS");
        post("/api/auth/login", null, Map.of("username", a.username().toUpperCase(), "password", PASSWORD))
                .andExpect(status().isOk());
    }

    @Test
    void sessionLastsOneCalendarMonthUtcAndMeDoesNotExtendIt() throws Exception {
        clock.set(Instant.parse("2027-01-31T10:00:00Z"));
        Session a = register();
        clock.reset();
        MvcResult me = get("/api/auth/me", a)
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.username").value(a.username()))
                .andExpect(jsonPath("$.expiresAt").value("2027-02-28T10:00:00Z"))
                .andReturn();
        assertThat(me.getResponse().getHeaders("Set-Cookie")).noneMatch(h -> h.startsWith("PT_SESSION"));
    }

    @Test
    void missingTamperedOrExpiredSessionIsUnauthorized() throws Exception {
        get("/api/auth/me", null)
                .andExpect(status().isUnauthorized())
                .andExpect(jsonPath("$.code").value("UNAUTHENTICATED"));
        Session a = register();
        Session tampered = new Session(new Cookie("PT_SESSION", a.cookie().getValue() + "x"), a.username(), a.userId());
        get("/api/auth/me", tampered).andExpect(status().isUnauthorized());
        clock.set(Instant.now().minusSeconds(40L * 24 * 3600));
        Session expired = register();
        clock.reset();
        get("/api/auth/me", expired).andExpect(status().isUnauthorized());
        // An expired cookie must not block logging in again.
        post("/api/auth/login", expired, Map.of("username", expired.username(), "password", PASSWORD))
                .andExpect(status().isOk());
    }

    @Test
    void stateChangingRequestsNeedCsrfAndLogoutClearsCookie() throws Exception {
        Session a = register();
        mvc.perform(org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post("/api/auth/logout")
                        .cookie(a.cookie()))
                .andExpect(status().isForbidden())
                .andExpect(jsonPath("$.code").value("CSRF_REJECTED"));
        mvc.perform(org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post("/api/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"username\":\"x\",\"password\":\"y\"}"))
                .andExpect(status().isForbidden());
        MvcResult out = post("/api/auth/logout", a, null)
                .andExpect(status().isNoContent())
                .andReturn();
        assertThat(out.getResponse().getHeaders("Set-Cookie"))
                .anyMatch(h -> h.startsWith("PT_SESSION=;") && h.contains("Max-Age=0"));
    }

    /** Every write endpoint, found from the controllers so that a new one cannot be forgotten. */
    @Test
    void everyWriteWithASessionCookieNeedsAMatchingCsrfToken() throws Exception {
        Session a = register();
        TreeSet<String> writes = new TreeSet<>();
        mappings.getHandlerMethods().keySet().forEach(info -> info.getMethodsCondition()
                .getMethods()
                .forEach(method -> info.getPatternValues().stream()
                        .filter(path ->
                                path.startsWith("/api/") && !method.name().equals("GET"))
                        .forEach(path -> writes.add(method + " " + path))));
        assertThat(writes)
                .contains(
                        "POST /api/notes",
                        "PUT /api/notes/{id}",
                        "DELETE /api/notes/{id}",
                        "POST /api/reminders",
                        "PUT /api/reminders/{id}",
                        "DELETE /api/reminders/{id}",
                        "POST /api/reminders/{id}/complete",
                        "POST /api/notifications/{id}/read",
                        "POST /api/notifications/read-all",
                        "PUT /api/notification-settings",
                        "DELETE /api/notification-settings/telegram",
                        "POST /api/push/devices",
                        "PUT /api/svg-collections/{id}",
                        "PUT /api/svg-collections/{id}/items/{itemId}",
                        "POST /api/svg-collections/{id}/commit",
                        "PUT /api/daily-info",
                        "POST /api/daily-info/send-now");
        for (String write : writes) {
            assertCsrfRejected(write, request(write).cookie(a.cookie()));
            assertCsrfRejected(write, request(write).cookie(a.cookie(), new Cookie("XSRF-TOKEN", "one")));
            assertCsrfRejected(write, request(write).cookie(a.cookie()).header("X-XSRF-TOKEN", "one"));
            assertCsrfRejected(
                    write,
                    request(write)
                            .cookie(a.cookie(), new Cookie("XSRF-TOKEN", "one"))
                            .header("X-XSRF-TOKEN", "two"));
            // With a matching pair the request reaches the endpoint (which may still reject the empty body or id).
            int status = send(request(write), a, null).andReturn().getResponse().getStatus();
            assertThat(status).as(write).isNotIn(401, 403);
        }
    }

    @Test
    void writeWithoutCsrfChangesNothingAndTheRetryWithTheIssuedTokenWorks() throws Exception {
        Session a = register();
        String note = "{\"title\":\"A\",\"content\":\"B\"}";
        MvcResult rejected = mvc.perform(MockMvcRequestBuilders.post("/api/notes")
                        .cookie(a.cookie())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(note))
                .andExpect(status().isForbidden())
                .andExpect(jsonPath("$.code").value("CSRF_REJECTED"))
                .andReturn();
        // Reads need no token.
        mvc.perform(MockMvcRequestBuilders.get("/api/notes").cookie(a.cookie()))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.length()").value(0));
        // What both clients do: send once more with the cookie that came with the 403.
        Cookie issued = rejected.getResponse().getCookie("XSRF-TOKEN");
        assertThat(issued).isNotNull();
        mvc.perform(MockMvcRequestBuilders.post("/api/notes")
                        .cookie(a.cookie(), issued)
                        .header("X-XSRF-TOKEN", issued.getValue())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(note))
                .andExpect(status().isCreated());
    }

    @Test
    void writeWithAnInvalidSessionAndACsrfTokenIsStillUnauthorized() throws Exception {
        Session a = register();
        Session tampered = new Session(new Cookie("PT_SESSION", a.cookie().getValue() + "x"), a.username(), a.userId());
        for (Session session : java.util.Arrays.asList(tampered, null))
            post("/api/notes", session, Map.of("title", "A", "content", "B"))
                    .andExpect(status().isUnauthorized())
                    .andExpect(jsonPath("$.code").value("UNAUTHENTICATED"));
    }

    private static MockHttpServletRequestBuilder request(String write) {
        String[] parts = write.split(" ");
        String path = parts[1].replaceAll("\\{[^}]+}", UUID.randomUUID().toString());
        return MockMvcRequestBuilders.request(HttpMethod.valueOf(parts[0]), java.net.URI.create(path));
    }

    private void assertCsrfRejected(String write, MockHttpServletRequestBuilder request) throws Exception {
        MvcResult result = mvc.perform(request).andReturn();
        assertThat(result.getResponse().getStatus()).as(write).isEqualTo(403);
        assertThat(read(result))
                .as(write)
                .isEqualTo(json.valueToTree(Map.of(
                        "code",
                        "CSRF_REJECTED",
                        "message",
                        "Yêu cầu không hợp lệ, hãy tải lại trang.",
                        "fieldErrors",
                        List.of())));
    }

    @Test
    void csrfCookieIsIssuedForTheSpa() throws Exception {
        MvcResult result = mvc.perform(
                        org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get("/api/auth/me"))
                .andReturn();
        assertThat(result.getResponse().getCookie("XSRF-TOKEN")).isNotNull();
        assertThat(result.getResponse().getCookie("XSRF-TOKEN").isHttpOnly()).isFalse();
    }
}
