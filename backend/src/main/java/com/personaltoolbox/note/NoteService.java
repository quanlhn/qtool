package com.personaltoolbox.note;

import com.personaltoolbox.common.ApiException;
import com.personaltoolbox.common.FieldErrors;
import com.personaltoolbox.common.TextNormalizer;
import java.time.Clock;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/** FR-03-G01–G06. Every query is scoped by the owner taken from the session (FR-COM-08). */
@Service
public class NoteService {
    static final int MAX_NOTES = 2000;
    static final int MAX_CONTENT = 100_000;

    private final NoteRepository notes;
    private final Clock clock;

    public NoteService(NoteRepository notes, Clock clock) {
        this.notes = notes;
        this.clock = clock;
    }

    @Transactional(readOnly = true)
    public List<NoteDtos.NoteSummary> list(UUID owner, String query) {
        return notes.search(owner, TextNormalizer.containsPattern(query == null ? "" : query.strip()));
    }

    @Transactional(readOnly = true)
    public NoteDtos.NoteView get(UUID owner, UUID id) {
        return NoteDtos.NoteView.of(find(owner, id));
    }

    @Transactional
    public NoteDtos.NoteView create(UUID owner, NoteDtos.NoteInput input) {
        Note note = new Note(UUID.randomUUID(), owner, clock.instant());
        apply(note, input);
        if (notes.countByOwnerId(owner) >= MAX_NOTES) throw ApiException.quota("Đã đạt tối đa 2.000 ghi chú.");
        return NoteDtos.NoteView.of(notes.saveAndFlush(note));
    }

    /** Rejects edits based on an older version and returns the current note for comparison (FR-03-G04). */
    @Transactional
    public NoteDtos.NoteView update(UUID owner, UUID id, NoteDtos.NoteInput input) {
        Note note = find(owner, id);
        if (input.version() == null)
            new FieldErrors().add("version", "Thiếu phiên bản.").throwIfAny();
        if (!input.version().equals(note.getVersion())) {
            throw new ApiException(
                    HttpStatus.CONFLICT,
                    "VERSION_CONFLICT",
                    "Ghi chú đã được sửa ở nơi khác.",
                    List.of(),
                    Map.of("current", NoteDtos.NoteView.of(note)));
        }
        apply(note, input);
        return NoteDtos.NoteView.of(notes.saveAndFlush(note));
    }

    @Transactional
    public void delete(UUID owner, UUID id) {
        notes.delete(find(owner, id));
    }

    private void apply(Note note, NoteDtos.NoteInput input) {
        FieldErrors errors = new FieldErrors();
        String title = errors.title("title", input.title(), 200);
        String content = input.content() == null ? "" : input.content();
        if (content.length() > MAX_CONTENT) errors.add("content", "Nội dung tối đa 100.000 ký tự.");
        errors.throwIfAny();
        note.edit(title, content, TextNormalizer.forSearch(title + "\n" + content), clock.instant());
    }

    private Note find(UUID owner, UUID id) {
        return notes.findByIdAndOwnerId(id, owner).orElseThrow(ApiException::notFound);
    }
}
