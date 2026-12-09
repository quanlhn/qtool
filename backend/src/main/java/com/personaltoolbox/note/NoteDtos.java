package com.personaltoolbox.note;

import java.time.Instant;
import java.util.UUID;

public final class NoteDtos {
    private NoteDtos() {}

    public record NoteInput(String title, String content, Long version) {}

    /** List row; {@code preview} is the first {@link #PREVIEW_CHARS} characters of the content (FR-03-G02). */
    public record NoteSummary(UUID id, String title, String preview, Instant updatedAt) {}

    public static final int PREVIEW_CHARS = 500;

    public record NoteView(UUID id, String title, String content, long version, Instant updatedAt) {
        static NoteView of(Note n) {
            return new NoteView(n.getId(), n.getTitle(), n.getContent(), n.getVersion(), n.getUpdatedAt());
        }
    }
}
