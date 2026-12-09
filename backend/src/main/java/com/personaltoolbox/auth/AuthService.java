package com.personaltoolbox.auth;

import com.personaltoolbox.common.ApiException;
import com.personaltoolbox.common.FieldErrors;
import com.personaltoolbox.security.JwtService;
import java.nio.charset.StandardCharsets;
import java.time.Clock;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.UUID;
import java.util.regex.Pattern;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.http.HttpStatus;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;

/** FR-01-A01–A03: username + password accounts. */
@Service
public class AuthService {
    private static final Pattern USERNAME = Pattern.compile("^[a-z0-9._-]{3,32}$");
    private static final String TAKEN = "Username đã được dùng.";

    private final UserAccountRepository users;
    private final PasswordEncoder encoder;
    private final JwtService jwt;
    private final Clock clock;
    /** Compared against when the username does not exist, so both failures cost the same (FR-01-A03). */
    private final String dummyHash;

    public AuthService(UserAccountRepository users, PasswordEncoder encoder, JwtService jwt, Clock clock) {
        this.users = users;
        this.encoder = encoder;
        this.jwt = jwt;
        this.clock = clock;
        this.dummyHash = encoder.encode("dummy-password-for-timing");
    }

    public record Result(AuthDtos.SessionUser user, JwtService.Issued issued) {}

    public Result register(AuthDtos.Credentials input) {
        String username = normalize(input.username());
        String password = input.password() == null ? "" : input.password();
        FieldErrors errors = new FieldErrors();
        if (!USERNAME.matcher(username).matches()) {
            errors.add("username", "Username gồm 3–32 ký tự: chữ thường a–z, số, dấu chấm, gạch dưới, gạch ngang.");
        }
        int bytes = password.getBytes(StandardCharsets.UTF_8).length;
        if (bytes < 8 || bytes > 72) errors.add("password", "Mật khẩu dài 8–72 ký tự.");
        errors.throwIfAny();
        if (users.existsByUsername(username)) throw taken();
        UserAccount account = new UserAccount(UUID.randomUUID(), username, encoder.encode(password), clock.instant());
        try {
            users.saveAndFlush(account);
        } catch (DataIntegrityViolationException race) {
            throw taken();
        }
        return start(account);
    }

    public Result login(AuthDtos.Credentials input) {
        String username = normalize(input.username());
        String password = input.password() == null ? "" : input.password();
        var account = users.findByUsername(username);
        String hash = account.map(UserAccount::getPasswordHash).orElse(dummyHash);
        boolean ok = encoder.matches(password, hash);
        if (account.isEmpty() || !ok) {
            throw new ApiException(
                    HttpStatus.UNAUTHORIZED, "INVALID_CREDENTIALS", "Username hoặc mật khẩu không đúng.");
        }
        return start(account.get());
    }

    /** /me: confirms the account still exists; never re-issues the token (FR-01-A05). */
    public AuthDtos.SessionUser current(UUID userId, java.time.Instant expiresAt) {
        UserAccount account = users.findById(userId)
                .orElseThrow(() -> new ApiException(HttpStatus.UNAUTHORIZED, "UNAUTHENTICATED", "Vui lòng đăng nhập."));
        return new AuthDtos.SessionUser(account.getId(), account.getUsername(), expiresAt);
    }

    private Result start(UserAccount account) {
        JwtService.Issued issued = jwt.issue(account.getId(), account.getUsername());
        return new Result(new AuthDtos.SessionUser(account.getId(), account.getUsername(), issued.expiresAt()), issued);
    }

    private static String normalize(String username) {
        return username == null ? "" : username.strip().toLowerCase(Locale.ROOT);
    }

    private static ApiException taken() {
        return new ApiException(
                HttpStatus.CONFLICT,
                "USERNAME_TAKEN",
                TAKEN,
                List.of(new ApiException.FieldMessage("username", TAKEN)),
                Map.of());
    }
}
