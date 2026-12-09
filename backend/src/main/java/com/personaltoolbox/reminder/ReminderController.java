package com.personaltoolbox.reminder;

import com.personaltoolbox.security.CurrentUser;
import java.util.List;
import java.util.UUID;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/reminders")
public class ReminderController {
    private final ReminderService reminders;

    public ReminderController(ReminderService reminders) {
        this.reminders = reminders;
    }

    @GetMapping
    List<ReminderDtos.ReminderView> list(@AuthenticationPrincipal Jwt jwt) {
        return reminders.list(CurrentUser.id(jwt));
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    ReminderDtos.ReminderView create(@AuthenticationPrincipal Jwt jwt, @RequestBody ReminderDtos.ReminderInput body) {
        return reminders.create(CurrentUser.id(jwt), body);
    }

    @GetMapping("/{id}")
    ReminderDtos.ReminderView get(@AuthenticationPrincipal Jwt jwt, @PathVariable UUID id) {
        return reminders.get(CurrentUser.id(jwt), id);
    }

    @PutMapping("/{id}")
    ReminderDtos.ReminderView update(
            @AuthenticationPrincipal Jwt jwt, @PathVariable UUID id, @RequestBody ReminderDtos.ReminderInput body) {
        return reminders.update(CurrentUser.id(jwt), id, body);
    }

    @PostMapping("/{id}/complete")
    ReminderDtos.ReminderView complete(@AuthenticationPrincipal Jwt jwt, @PathVariable UUID id) {
        return reminders.complete(CurrentUser.id(jwt), id);
    }

    @DeleteMapping("/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    void delete(@AuthenticationPrincipal Jwt jwt, @PathVariable UUID id) {
        reminders.delete(CurrentUser.id(jwt), id);
    }
}
