package com.personaltoolbox.auth;

import java.time.Instant;
import java.util.UUID;

public final class AuthDtos {
    private AuthDtos() {}

    public record Credentials(String username, String password) {}

    public record SessionUser(UUID userId, String username, Instant expiresAt) {}
}
