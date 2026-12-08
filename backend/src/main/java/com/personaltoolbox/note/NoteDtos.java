package com.personaltoolbox.note;

import java.time.Instant;
import java.util.UUID;

public final class NoteDtos {
    private NoteDtos() {}

    public record NoteInput(String title, String content, Long version) {}

    public record NoteSummary(UUID id, String title, Instant updatedAt) {}

    public record NoteView(UUID id, String title, String content, long version, Instant updatedAt) {
        static NoteView of(Note n) {
            return new NoteView(n.getId(), n.getTitle(), n.getContent(), n.getVersion(), n.getUpdatedAt());
        }
    }
}
