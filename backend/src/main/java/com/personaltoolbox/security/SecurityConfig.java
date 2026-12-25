package com.personaltoolbox.security;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.personaltoolbox.common.GlobalExceptionHandler;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import java.io.IOException;
import java.util.List;
import java.util.Set;
import java.util.function.Supplier;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.http.MediaType;
import org.springframework.security.config.Customizer;
import org.springframework.security.config.ObjectPostProcessor;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.config.http.SessionCreationPolicy;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.security.oauth2.server.resource.web.BearerTokenResolver;
import org.springframework.security.web.SecurityFilterChain;
import org.springframework.security.web.csrf.CookieCsrfTokenRepository;
import org.springframework.security.web.csrf.CsrfFilter;
import org.springframework.security.web.csrf.CsrfToken;
import org.springframework.security.web.csrf.CsrfTokenRequestAttributeHandler;
import org.springframework.security.web.csrf.CsrfTokenRequestHandler;
import org.springframework.security.web.csrf.XorCsrfTokenRequestAttributeHandler;
import org.springframework.util.StringUtils;
import org.springframework.web.util.WebUtils;

/** JWT in HttpOnly cookie + CSRF double-submit cookie (research R1/R2, CODING-PRINCIPLES §2). */
@Configuration
public class SecurityConfig {
    public static final String SESSION_COOKIE = "PT_SESSION";
    /** Endpoints that must work with a missing, expired or foreign session cookie. */
    static final Set<String> PUBLIC_AUTH = Set.of("/api/auth/register", "/api/auth/login", "/api/auth/logout");

    @Bean
    SecurityFilterChain api(HttpSecurity http, ObjectMapper json) throws Exception {
        http.csrf(csrf -> csrf.csrfTokenRepository(CookieCsrfTokenRepository.withHttpOnlyFalse())
                        .csrfTokenRequestHandler(new SpaCsrfTokenRequestHandler())
                        .withObjectPostProcessor(new CsrfForCookieSessions()))
                .sessionManagement(s -> s.sessionCreationPolicy(SessionCreationPolicy.STATELESS))
                .httpBasic(b -> b.disable())
                .formLogin(f -> f.disable())
                .logout(l -> l.disable())
                .requestCache(c -> c.disable())
                .authorizeHttpRequests(a -> a.requestMatchers(PUBLIC_AUTH.toArray(String[]::new))
                        .permitAll()
                        .requestMatchers("/api/**")
                        .authenticated()
                        .anyRequest()
                        .permitAll())
                .oauth2ResourceServer(o -> o.bearerTokenResolver(cookieTokenResolver())
                        .jwt(Customizer.withDefaults())
                        .authenticationEntryPoint(
                                (req, res, ex) -> write(json, res, 401, "UNAUTHENTICATED", "Vui lòng đăng nhập.")))
                .exceptionHandling(e -> e.authenticationEntryPoint(
                                (req, res, ex) -> write(json, res, 401, "UNAUTHENTICATED", "Vui lòng đăng nhập."))
                        .accessDeniedHandler((req, res, ex) ->
                                write(json, res, 403, "CSRF_REJECTED", "Yêu cầu không hợp lệ, hãy tải lại trang.")));
        return http.build();
    }

    @Bean
    PasswordEncoder passwordEncoder() {
        return new BCryptPasswordEncoder();
    }

    /** Reads the JWT only from the session cookie; ignores Authorization headers and the public auth endpoints. */
    static BearerTokenResolver cookieTokenResolver() {
        return request -> {
            if (PUBLIC_AUTH.contains(request.getRequestURI())) return null;
            var cookie = WebUtils.getCookie(request, SESSION_COOKIE);
            return cookie == null || cookie.getValue().isBlank() ? null : cookie.getValue();
        };
    }

    private static void write(ObjectMapper json, HttpServletResponse res, int status, String code, String message)
            throws IOException {
        res.setStatus(status);
        res.setContentType(MediaType.APPLICATION_JSON_VALUE);
        res.setCharacterEncoding("UTF-8");
        json.writeValue(res.getOutputStream(), GlobalExceptionHandler.body(code, message, List.of()));
    }

    /**
     * oauth2ResourceServer() exempts every request with a bearer token from CSRF, assuming the token came from a header
     * that browsers never add by themselves. Ours comes from a cookie, so all writes must be checked (FR-01-A06).
     */
    static final class CsrfForCookieSessions implements ObjectPostProcessor<CsrfFilter> {
        @Override
        public <O extends CsrfFilter> O postProcess(O filter) {
            filter.setRequireCsrfProtectionMatcher(CsrfFilter.DEFAULT_CSRF_MATCHER);
            return filter;
        }
    }

    /** Spring Security reference "Single-Page Applications": raw token from header, always render the cookie. */
    static final class SpaCsrfTokenRequestHandler implements CsrfTokenRequestHandler {
        private final CsrfTokenRequestHandler plain = new CsrfTokenRequestAttributeHandler();
        private final CsrfTokenRequestHandler xor = new XorCsrfTokenRequestAttributeHandler();

        @Override
        public void handle(HttpServletRequest request, HttpServletResponse response, Supplier<CsrfToken> csrfToken) {
            xor.handle(request, response, csrfToken);
            csrfToken.get();
        }

        @Override
        public String resolveCsrfTokenValue(HttpServletRequest request, CsrfToken csrfToken) {
            String header = request.getHeader(csrfToken.getHeaderName());
            return (StringUtils.hasText(header) ? plain : xor).resolveCsrfTokenValue(request, csrfToken);
        }
    }
}
