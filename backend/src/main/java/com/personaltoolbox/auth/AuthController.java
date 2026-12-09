package com.personaltoolbox.auth;

import com.personaltoolbox.security.CurrentUser;
import com.personaltoolbox.security.JwtService;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/auth")
public class AuthController {
    private final AuthService auth;
    private final JwtService jwt;

    public AuthController(AuthService auth, JwtService jwt) {
        this.auth = auth;
        this.jwt = jwt;
    }

    @PostMapping("/register")
    ResponseEntity<AuthDtos.SessionUser> register(@RequestBody AuthDtos.Credentials body) {
        return withSession(HttpStatus.CREATED, auth.register(body));
    }

    @PostMapping("/login")
    ResponseEntity<AuthDtos.SessionUser> login(@RequestBody AuthDtos.Credentials body) {
        return withSession(HttpStatus.OK, auth.login(body));
    }

    @PostMapping("/logout")
    ResponseEntity<Void> logout() {
        return ResponseEntity.noContent()
                .header(HttpHeaders.SET_COOKIE, jwt.clearedCookie().toString())
                .build();
    }

    @GetMapping("/me")
    AuthDtos.SessionUser me(@AuthenticationPrincipal Jwt token) {
        return auth.current(CurrentUser.id(token), token.getExpiresAt());
    }

    private ResponseEntity<AuthDtos.SessionUser> withSession(HttpStatus status, AuthService.Result result) {
        return ResponseEntity.status(status)
                .header(
                        HttpHeaders.SET_COOKIE,
                        jwt.sessionCookie(result.issued()).toString())
                .body(result.user());
    }
}
