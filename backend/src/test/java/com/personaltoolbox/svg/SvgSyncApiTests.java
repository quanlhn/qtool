package com.personaltoolbox.svg;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.content;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.header;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.personaltoolbox.support.ApiTestSupport;
import java.nio.charset.StandardCharsets;
import java.util.Base64;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.jdbc.core.JdbcTemplate;

/** US4 — FR-06-S02–S07. */
public class SvgSyncApiTests extends ApiTestSupport {
    @Autowired
    private JdbcTemplate jdbc;

    public static String sha(byte[] bytes) {
        return SvgSyncService.sha256(bytes);
    }

    static byte[] svg(String label) {
        return ("<svg xmlns=\"http://www.w3.org/2000/svg\"><title>" + label + "</title></svg>")
                .getBytes(StandardCharsets.UTF_8);
    }

    static Map<String, Object> upload(String name, byte[] bytes) {
        return Map.of(
                "name",
                name,
                "sizeBytes",
                bytes.length,
                "sha256",
                SvgSyncService.sha256(bytes),
                "contentBase64",
                Base64.getEncoder().encodeToString(bytes));
    }

    private String collection(Session s, String name) throws Exception {
        String id = UUID.randomUUID().toString();
        put("/api/svg-collections/" + id, s, Map.of("name", name)).andExpect(status().isCreated());
        return "/api/svg-collections/" + id;
    }

    @Test
    void uploadIsIdempotentAndCommitMakesTheSetVisible() throws Exception {
        Session a = register();
        String c = collection(a, "Icon");
        byte[] one = svg("1");
        put(c + "/items/item-1", a, upload("a.svg", one))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.committed").value(false));
        put(c + "/items/item-1", a, upload("a.svg", one)).andExpect(status().isOk());
        put(c + "/items/item-2", a, upload("b.svg", svg("2"))).andExpect(status().isCreated());
        get(c, a).andExpect(jsonPath("$.itemCount").value(0));
        get(c + "/items/item-1/content", a).andExpect(status().isNotFound());
        post(c + "/commit", a, Map.of("name", "Icon dự án", "itemIds", List.of("item-1", "item-2")))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.name").value("Icon dự án"))
                .andExpect(jsonPath("$.itemCount").value(2))
                .andExpect(jsonPath("$.totalBytes").value(one.length + svg("2").length));
        get(c + "/items", a)
                .andExpect(jsonPath("$[0].committed").value(true))
                .andExpect(jsonPath("$.length()").value(2));
        put(c + "/items/item-1", a, upload("a.svg", one))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.committed").value(true));
        get("/api/svg-collections", a).andExpect(jsonPath("$[0].name").value("Icon dự án"));
        put(c, a, Map.of("name", "Khác"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.name").value("Icon dự án"));
    }

    @Test
    void contentIsOriginalBytesAsNonRenderedDownload() throws Exception {
        Session a = register();
        String c = collection(a, "Bộ");
        byte[] utf16 = "﻿<svg xmlns=\"http://www.w3.org/2000/svg\"/>".getBytes(StandardCharsets.UTF_16LE);
        put(c + "/items/x", a, upload("tên có dấu.svg", utf16)).andExpect(status().isCreated());
        post(c + "/commit", a, Map.of("name", "Bộ", "itemIds", List.of("x"))).andExpect(status().isOk());
        get(c + "/items/x/content", a)
                .andExpect(status().isOk())
                .andExpect(header().string("Content-Type", "application/octet-stream"))
                .andExpect(header().string("X-Content-Type-Options", "nosniff"))
                .andExpect(header().string("Content-Disposition", org.hamcrest.Matchers.startsWith("attachment")))
                .andExpect(header().string("Cache-Control", org.hamcrest.Matchers.containsString("no-store")))
                .andExpect(content().bytes(utf16));
    }

    @Test
    void commitRequiresUploadedItemsAndDropsUnlistedOnes() throws Exception {
        Session a = register();
        String c = collection(a, "Bộ");
        put(c + "/items/a", a, upload("a.svg", svg("a"))).andExpect(status().isCreated());
        put(c + "/items/b", a, upload("b.svg", svg("b"))).andExpect(status().isCreated());
        post(c + "/commit", a, Map.of("name", "Bộ", "itemIds", List.of("a", "b", "c")))
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.code").value("ITEMS_MISSING"))
                .andExpect(jsonPath("$.missingItemIds[0]").value("c"));
        get(c, a).andExpect(jsonPath("$.itemCount").value(0));
        post(c + "/commit", a, Map.of("name", "Bộ", "itemIds", List.of("a", "b")))
                .andExpect(jsonPath("$.itemCount").value(2));
        post(c + "/commit", a, Map.of("name", "Bộ mới", "itemIds", List.of("a")))
                .andExpect(jsonPath("$.itemCount").value(1))
                .andExpect(jsonPath("$.name").value("Bộ mới"));
        get(c + "/items", a)
                .andExpect(jsonPath("$.length()").value(1))
                .andExpect(jsonPath("$[0].id").value("a"));
        post(c + "/commit", a, Map.of("name", "Bộ", "itemIds", List.of())).andExpect(status().isBadRequest());
    }

    @Test
    void rejectsBadHashSizeAndNonSvg() throws Exception {
        Session a = register();
        String c = collection(a, "Bộ");
        Map<String, Object> wrongSha = new java.util.HashMap<>(upload("a.svg", svg("a")));
        wrongSha.put("sha256", "0".repeat(64));
        put(c + "/items/a", a, wrongSha)
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.fieldErrors[0].field").value("sha256"));
        put(c + "/items/b", a, upload("b.txt", "hello".getBytes(StandardCharsets.UTF_8)))
                .andExpect(status().isBadRequest());
        byte[] big = new byte[1024 * 1024 + 1];
        put(c + "/items/c", a, upload("big.svg", big))
                .andExpect(status().isUnprocessableEntity())
                .andExpect(jsonPath("$.message").value(org.hamcrest.Matchers.containsString("big.svg")));
        put(c + "/items/bad%20id", a, upload("a.svg", svg("a"))).andExpect(status().isBadRequest());
    }

    @Test
    void accountQuotaOf2000ItemsAnd50MiB() throws Exception {
        Session a = register();
        String c = collection(a, "Bộ");
        String collectionId = c.substring(c.lastIndexOf('/') + 1);
        jdbc.update(
                """
            INSERT INTO svg_account_item (collection_id, id, owner_id, name, size_bytes, sha256, content, committed, created_at)
            SELECT ?::uuid, 'f' || g, ?::uuid, 'f.svg', 26214, repeat('a', 64), '\\x00'::bytea, true, now() FROM generate_series(1, 2000) g""",
                collectionId,
                a.userId());
        put(c + "/items/one-more", a, upload("x.svg", svg("x")))
                .andExpect(status().isUnprocessableEntity())
                .andExpect(jsonPath("$.code").value("QUOTA_EXCEEDED"));
        jdbc.update("DELETE FROM svg_account_item WHERE collection_id = ?::uuid AND id <> 'f1'", collectionId);
        jdbc.update("UPDATE svg_account_item SET size_bytes = ? WHERE collection_id = ?::uuid", 1048576, collectionId);
        jdbc.update(
                """
            INSERT INTO svg_account_item (collection_id, id, owner_id, name, size_bytes, sha256, content, committed, created_at)
            SELECT ?::uuid, 'g' || g, ?::uuid, 'g.svg', 1048576, repeat('a', 64), '\\x00'::bytea, true, now() FROM generate_series(1, 49) g""",
                collectionId,
                a.userId());
        put(c + "/items/one-more", a, upload("x.svg", svg("x"))).andExpect(status().isUnprocessableEntity());
        assertThat(jdbc.queryForObject("SELECT count(*) FROM svg_account_item WHERE id = 'one-more'", Long.class))
                .isZero();
    }
}
