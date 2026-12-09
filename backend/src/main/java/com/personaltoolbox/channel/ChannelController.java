package com.personaltoolbox.channel;

import com.personaltoolbox.security.CurrentUser;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

/** docs/openapi.yaml tags notification-settings and push. */
@RestController
public class ChannelController {
    private final ChannelSettingsService channels;

    public ChannelController(ChannelSettingsService channels) {
        this.channels = channels;
    }

    @GetMapping("/api/notification-settings")
    ChannelDtos.SettingsView get(@AuthenticationPrincipal Jwt jwt) {
        return channels.view(CurrentUser.id(jwt));
    }

    @PutMapping("/api/notification-settings")
    ChannelDtos.SettingsView update(@AuthenticationPrincipal Jwt jwt, @RequestBody ChannelDtos.SettingsInput body) {
        return channels.update(CurrentUser.id(jwt), body);
    }

    @PostMapping("/api/notification-settings/telegram/link")
    ChannelDtos.TelegramLink link(@AuthenticationPrincipal Jwt jwt) {
        return channels.createLink(CurrentUser.id(jwt));
    }

    @DeleteMapping("/api/notification-settings/telegram")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    void unlink(@AuthenticationPrincipal Jwt jwt) {
        channels.unlink(CurrentUser.id(jwt));
    }

    @PostMapping("/api/notification-settings/test")
    ChannelDtos.SendResults test(@AuthenticationPrincipal Jwt jwt) {
        return channels.test(CurrentUser.id(jwt));
    }

    @GetMapping("/api/push/config")
    ChannelDtos.PushConfig pushConfig() {
        return channels.pushConfig();
    }

    @PostMapping("/api/push/devices")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    void register(@AuthenticationPrincipal Jwt jwt, @RequestBody ChannelDtos.DeviceInput body) {
        channels.registerDevice(CurrentUser.id(jwt), body);
    }

    @PostMapping("/api/push/devices/unregister")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    void unregister(@AuthenticationPrincipal Jwt jwt, @RequestBody ChannelDtos.DeviceInput body) {
        channels.unregisterDevice(CurrentUser.id(jwt), body);
    }
}
