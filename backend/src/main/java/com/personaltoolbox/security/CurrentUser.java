package com.personaltoolbox.security;

import java.util.UUID;
import org.springframework.security.oauth2.jwt.Jwt;

/** Identity always comes from the verified session token, never from the request body (FR-COM-08). */
public final class CurrentUser {
    private CurrentUser() {}

    public static UUID id(Jwt jwt) {
        return UUID.fromString(jwt.getSubject());
    }
}
