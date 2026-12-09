package com.personaltoolbox.auth;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.personaltoolbox.support.ApiTestSupport;
import jakarta.servlet.http.Cookie;
import java.time.Instant;
import java.util.Map;
import org.junit.jupiter.api.Test;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MvcResult;

/** US1 — FR-01-A01–A03, A05, A06. */
class AuthApiTests extends ApiTestSupport {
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

    @Test
    void csrfCookieIsIssuedForTheSpa() throws Exception {
        MvcResult result = mvc.perform(
                        org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get("/api/auth/me"))
                .andReturn();
        assertThat(result.getResponse().getCookie("XSRF-TOKEN")).isNotNull();
        assertThat(result.getResponse().getCookie("XSRF-TOKEN").isHttpOnly()).isFalse();
    }
}
