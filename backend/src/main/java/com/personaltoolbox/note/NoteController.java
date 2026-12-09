package com.personaltoolbox.note;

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
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/notes")
public class NoteController {
    private final NoteService notes;

    public NoteController(NoteService notes) {
        this.notes = notes;
    }

    @GetMapping
    List<NoteDtos.NoteSummary> list(@AuthenticationPrincipal Jwt jwt, @RequestParam(required = false) String q) {
        return notes.list(CurrentUser.id(jwt), q);
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    NoteDtos.NoteView create(@AuthenticationPrincipal Jwt jwt, @RequestBody NoteDtos.NoteInput body) {
        return notes.create(CurrentUser.id(jwt), body);
    }

    @GetMapping("/{id}")
    NoteDtos.NoteView get(@AuthenticationPrincipal Jwt jwt, @PathVariable UUID id) {
        return notes.get(CurrentUser.id(jwt), id);
    }

    @PutMapping("/{id}")
    NoteDtos.NoteView update(
            @AuthenticationPrincipal Jwt jwt, @PathVariable UUID id, @RequestBody NoteDtos.NoteInput body) {
        return notes.update(CurrentUser.id(jwt), id, body);
    }

    @DeleteMapping("/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    void delete(@AuthenticationPrincipal Jwt jwt, @PathVariable UUID id) {
        notes.delete(CurrentUser.id(jwt), id);
    }
}
