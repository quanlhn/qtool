package com.personaltoolbox.svg;

import com.personaltoolbox.common.ApiException;
import com.personaltoolbox.common.FieldErrors;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.time.Clock;
import java.util.ArrayList;
import java.util.Base64;
import java.util.HexFormat;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.UUID;
import java.util.regex.Pattern;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/** FR-06-S02–S07: resumable, idempotent upload, then an atomic commit of the item set. */
@Service
public class SvgSyncService {
    static final int MAX_ITEMS = 2000;
    static final long MAX_TOTAL_BYTES = 50L * 1024 * 1024;
    static final int MAX_ITEM_BYTES = 1024 * 1024;
    private static final Pattern ITEM_ID = Pattern.compile("^[A-Za-z0-9-]{1,64}$");
    private static final Pattern SHA = Pattern.compile("^[0-9a-f]{64}$");

    private final SvgCollectionRepository collections;
    private final SvgAccountItemRepository items;
    private final Clock clock;

    SvgSyncService(SvgCollectionRepository collections, SvgAccountItemRepository items, Clock clock) {
        this.collections = collections;
        this.items = items;
        this.clock = clock;
    }

    @Transactional(readOnly = true)
    public List<SvgDtos.CollectionView> list(UUID owner) {
        return collections.views(owner);
    }

    @Transactional(readOnly = true)
    public SvgDtos.CollectionView get(UUID owner, UUID id) {
        return collections.view(owner, id).orElseThrow(ApiException::notFound);
    }

    /** Returns true when created. Another owner's ID is reported as not found (FR-COM-08). */
    @Transactional
    public boolean put(UUID owner, UUID id, SvgDtos.CollectionInput input) {
        var existing = collections.findById(id);
        if (existing.isPresent()) {
            if (!existing.get().getOwnerId().equals(owner)) throw ApiException.notFound();
            return false;
        }
        FieldErrors errors = new FieldErrors();
        String name = name(errors, input.name());
        errors.throwIfAny();
        collections.save(new SvgCollection(id, owner, name, clock.instant()));
        return true;
    }

    @Transactional(readOnly = true)
    public List<SvgDtos.ItemView> items(UUID owner, UUID collectionId) {
        owned(owner, collectionId);
        return items.views(collectionId);
    }

    /** Returns true when stored, false when the same bytes were already there (FR-06-S04). */
    @Transactional
    public boolean putItem(UUID owner, UUID collectionId, String itemId, SvgDtos.ItemUpload input) {
        SvgCollection collection = collections
                .lockById(collectionId)
                .filter(c -> c.getOwnerId().equals(owner))
                .orElseThrow(ApiException::notFound);
        FieldErrors errors = new FieldErrors();
        if (!ITEM_ID.matcher(itemId).matches()) errors.add("id", "ID mục không hợp lệ.");
        String name = input.name() == null ? "" : input.name().strip();
        if (name.isEmpty() || name.length() > 255) errors.add("name", "Tên tệp 1–255 ký tự.");
        if (input.sha256() == null || !SHA.matcher(input.sha256()).matches())
            errors.add("sha256", "SHA-256 không hợp lệ.");
        if (input.sizeBytes() == null || input.sizeBytes() < 1) errors.add("sizeBytes", "Kích thước không hợp lệ.");
        errors.throwIfAny();
        if (input.sizeBytes() > MAX_ITEM_BYTES) throw ApiException.quota("Mục \"" + name + "\" vượt 1 MiB.");
        byte[] bytes;
        try {
            bytes = Base64.getDecoder().decode(input.contentBase64() == null ? "" : input.contentBase64());
        } catch (IllegalArgumentException e) {
            errors.add("contentBase64", "Nội dung không hợp lệ.").throwIfAny();
            return false;
        }
        if (bytes.length != input.sizeBytes()) errors.add("sizeBytes", "Kích thước không khớp nội dung.");
        else if (!sha256(bytes).equals(input.sha256())) errors.add("sha256", "SHA-256 không khớp nội dung.");
        else if (!looksLikeSvg(bytes)) errors.add("contentBase64", "Nội dung không phải SVG.");
        errors.throwIfAny();

        var key = new SvgAccountItem.Key(collection.getId(), itemId);
        var existing = items.findById(key);
        if (existing.isPresent() && existing.get().sha256().equals(input.sha256())) return false;
        SvgDtos.Usage usage = items.usage(owner);
        long count = usage.count() + (existing.isPresent() ? 0 : 1);
        long total = usage.bytes() - existing.map(SvgAccountItem::sizeBytes).orElse(0) + bytes.length;
        if (count > MAX_ITEMS || total > MAX_TOTAL_BYTES) {
            throw ApiException.quota("Vượt hạn mức 2.000 mục / 50 MiB cho bộ SVG.");
        }
        SvgAccountItem item =
                existing.orElseGet(() -> new SvgAccountItem(collection.getId(), itemId, owner, clock.instant()));
        item.upload(name, bytes, input.sha256());
        items.save(item);
        return true;
    }

    @Transactional(readOnly = true)
    public SvgDtos.Content content(UUID owner, UUID collectionId, String itemId) {
        owned(owner, collectionId);
        return items.committedContent(collectionId, itemId).orElseThrow(ApiException::notFound);
    }

    /** Makes the account collection match the listed IDs and name in one transaction (FR-06-S03/S04). */
    @Transactional
    public SvgDtos.CollectionView commit(UUID owner, UUID collectionId, SvgDtos.CommitInput input) {
        SvgCollection collection = collections
                .lockById(collectionId)
                .filter(c -> c.getOwnerId().equals(owner))
                .orElseThrow(ApiException::notFound);
        FieldErrors errors = new FieldErrors();
        String name = name(errors, input.name());
        Set<String> ids = new LinkedHashSet<>(input.itemIds() == null ? List.of() : input.itemIds());
        if (ids.isEmpty() || ids.size() > MAX_ITEMS) errors.add("itemIds", "Danh sách mục phải có 1–2.000 mục.");
        errors.throwIfAny();
        Set<String> uploaded = new LinkedHashSet<>();
        items.views(collectionId).forEach(v -> uploaded.add(v.id()));
        List<String> missing = new ArrayList<>(ids);
        missing.removeAll(uploaded);
        if (!missing.isEmpty()) {
            throw new ApiException(
                    HttpStatus.CONFLICT,
                    "ITEMS_MISSING",
                    "Một số mục chưa được tải lên.",
                    List.of(),
                    Map.of("missingItemIds", missing));
        }
        items.commit(collectionId, ids);
        items.deleteOthers(collectionId, ids);
        collection.committed(name, clock.instant());
        collections.flush();
        return get(owner, collectionId);
    }

    private void owned(UUID owner, UUID collectionId) {
        collections
                .findById(collectionId)
                .filter(c -> c.getOwnerId().equals(owner))
                .orElseThrow(ApiException::notFound);
    }

    private static String name(FieldErrors errors, String raw) {
        String name = raw == null ? "" : raw.strip();
        if (name.isEmpty() || name.length() > 80) errors.add("name", "Tên bộ 1–80 ký tự.");
        return name;
    }

    static String sha256(byte[] bytes) {
        try {
            return HexFormat.of().formatHex(MessageDigest.getInstance("SHA-256").digest(bytes));
        } catch (NoSuchAlgorithmException e) {
            throw new IllegalStateException(e);
        }
    }

    /** Coarse server check only; readers always run the full frontend safety check before display (research R8). */
    static boolean looksLikeSvg(byte[] bytes) {
        String text;
        if (bytes.length >= 2 && (bytes[0] & 0xFF) == 0xFE && (bytes[1] & 0xFF) == 0xFF)
            text = new String(bytes, StandardCharsets.UTF_16BE);
        else if (bytes.length >= 2 && (bytes[0] & 0xFF) == 0xFF && (bytes[1] & 0xFF) == 0xFE)
            text = new String(bytes, StandardCharsets.UTF_16LE);
        else text = new String(bytes, StandardCharsets.UTF_8);
        text = text.replace("﻿", "").stripLeading();
        return text.startsWith("<") && text.contains("<svg");
    }
}
