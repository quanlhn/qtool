package com.personaltoolbox.note;

import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.fasterxml.jackson.databind.JsonNode;
import com.personaltoolbox.support.ApiTestSupport;
import java.util.HashMap;
import java.util.Map;
import org.hamcrest.Matchers;
import org.junit.jupiter.api.Test;

/** US2 — FR-03-G01–G06. */
class NoteApiTests extends ApiTestSupport {
    private JsonNode create(Session s, String title, String content) throws Exception {
        return body(post("/api/notes", s, Map.of("title", title, "content", content))
                .andExpect(status().isCreated()));
    }

    @Test
    void createListNewestFirstAndRejectBlankTitle() throws Exception {
        Session a = register();
        create(a, "Cũ", "");
        JsonNode newer = create(a, "  Mới  ", "nội dung");
        get("/api/notes", a)
                .andExpect(jsonPath("$[0].title").value("Mới"))
                .andExpect(jsonPath("$[0].id").value(newer.get("id").asText()))
                .andExpect(jsonPath("$[0].content").doesNotExist())
                .andExpect(jsonPath("$[0].preview").value("nội dung"))
                .andExpect(jsonPath("$[1].title").value("Cũ"));
        create(a, "Dài", "x".repeat(800));
        get("/api/notes", a).andExpect(jsonPath("$[0].preview").value("x".repeat(500)));
        post("/api/notes", a, Map.of("title", "   ", "content", "x"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.fieldErrors[0].field").value("title"));
        post("/api/notes", a, Map.of("title", "x".repeat(201), "content", "")).andExpect(status().isBadRequest());
        post("/api/notes", a, Map.of("title", "x", "content", "y".repeat(100_001)))
                .andExpect(status().isBadRequest());
    }

    @Test
    void searchIgnoresAccentsAndCaseAndTreatsWildcardsLiterally() throws Exception {
        Session a = register();
        create(a, "Họp nhóm", "");
        create(a, "Mua sắm", "Đi CHỢ");
        create(a, "Giảm 50%", "");
        create(a, "Giảm 50 lần", "");
        get("/api/notes?q=HOP", a)
                .andExpect(jsonPath("$.length()").value(1))
                .andExpect(jsonPath("$[0].title").value("Họp nhóm"));
        get("/api/notes?q=cho", a).andExpect(jsonPath("$[0].title").value("Mua sắm"));
        get("/api/notes?q=50%25", a)
                .andExpect(jsonPath("$.length()").value(1))
                .andExpect(jsonPath("$[0].title").value("Giảm 50%"));
        get("/api/notes?q=khong-co", a).andExpect(jsonPath("$.length()").value(0));
    }

    @Test
    void staleVersionIsAConflictWithCurrentNoteAndDeliberateOverwriteWorks() throws Exception {
        Session a = register();
        JsonNode note = create(a, "Họp", "gốc");
        String path = "/api/notes/" + note.get("id").asText();
        put(path, a, Map.of("title", "Họp", "content", "tab 1", "version", 0))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.version").value(1));
        put(path, a, Map.of("title", "Họp", "content", "tab 2", "version", 0))
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.code").value("VERSION_CONFLICT"))
                .andExpect(jsonPath("$.current.content").value("tab 1"))
                .andExpect(jsonPath("$.current.version").value(1));
        put(path, a, Map.of("title", "Họp", "content", "tab 2", "version", 1))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.version").value(2));
        get(path, a).andExpect(jsonPath("$.content").value("tab 2"));
        Map<String, Object> noVersion = new HashMap<>(Map.of("title", "Họp", "content", "x"));
        put(path, a, noVersion).andExpect(status().isBadRequest());
    }

    @Test
    void deleteRemovesNote() throws Exception {
        Session a = register();
        String path = "/api/notes/" + create(a, "Xóa", "").get("id").asText();
        delete(path, a).andExpect(status().isNoContent());
        get(path, a)
                .andExpect(status().isNotFound())
                .andExpect(jsonPath("$.code").value("NOT_FOUND"));
        get("/api/notes/not-a-uuid", a).andExpect(status().isNotFound());
    }

    @Test
    void quotaOf2000Notes() throws Exception {
        Session a = register();
        JsonNode first = create(a, "1", "");
        // Fill directly to keep the test fast; the service counts rows per owner.
        jdbcFill(a.userId(), 1999);
        post("/api/notes", a, Map.of("title", "quá", "content", ""))
                .andExpect(status().isUnprocessableEntity())
                .andExpect(jsonPath("$.code").value("QUOTA_EXCEEDED"));
        get("/api/notes", a)
                .andExpect(jsonPath("$.length()").value(2000))
                .andExpect(jsonPath("$[*].id", Matchers.hasItem(first.get("id").asText())));
    }

    @org.springframework.beans.factory.annotation.Autowired
    private org.springframework.jdbc.core.JdbcTemplate jdbc;

    private void jdbcFill(String owner, int count) {
        jdbc.update(
                """
            INSERT INTO note (id, owner_id, title, content, search_text, version, created_at, updated_at)
            SELECT gen_random_uuid(), ?::uuid, 'n' || g, '', 'n' || g, 0, now() - interval '1 day', now() - interval '1 day'
            FROM generate_series(1, ?) g""",
                owner,
                count);
    }
}
