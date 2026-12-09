package com.personaltoolbox.daily;

import com.personaltoolbox.security.CurrentUser;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

/** docs/openapi.yaml tag daily-info. */
@RestController
@RequestMapping("/api/daily-info")
public class DailyDigestController {
    private final DailyDigestService digests;

    public DailyDigestController(DailyDigestService digests) {
        this.digests = digests;
    }

    /** timeZone: the device zone, used only for the default of an account that never saved settings. */
    @GetMapping
    DailyDigestDtos.Settings get(@AuthenticationPrincipal Jwt jwt, @RequestParam(required = false) String timeZone) {
        return digests.get(CurrentUser.id(jwt), timeZone);
    }

    @PutMapping
    DailyDigestDtos.Settings update(@AuthenticationPrincipal Jwt jwt, @RequestBody DailyDigestDtos.Input body) {
        return digests.update(CurrentUser.id(jwt), body);
    }

    @PostMapping("/send-now")
    DailyDigestDtos.SendNow sendNow(@AuthenticationPrincipal Jwt jwt) {
        return digests.sendNow(CurrentUser.id(jwt));
    }
}
