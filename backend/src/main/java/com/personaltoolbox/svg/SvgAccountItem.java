package com.personaltoolbox.svg;

import jakarta.persistence.Basic;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.FetchType;
import jakarta.persistence.Id;
import jakarta.persistence.IdClass;
import jakarta.persistence.Table;
import java.io.Serializable;
import java.time.Instant;
import java.util.Objects;
import java.util.UUID;

/** Original bytes of one local SVG item; listing queries use projections so content is read only on demand. */
@Entity
@Table(name = "svg_account_item")
@IdClass(SvgAccountItem.Key.class)
public class SvgAccountItem {
    @Id
    @Column(name = "collection_id")
    private UUID collectionId;

    @Id
    @Column(length = 64)
    private String id;

    @Column(name = "owner_id", nullable = false)
    private UUID ownerId;

    @Column(nullable = false, length = 255)
    private String name;

    @Column(name = "size_bytes", nullable = false)
    private int sizeBytes;

    @Column(nullable = false, length = 64)
    private String sha256;

    @Basic(fetch = FetchType.LAZY)
    @Column(nullable = false)
    private byte[] content;

    @Column(nullable = false)
    private boolean committed;

    @Column(name = "created_at", nullable = false)
    private Instant createdAt;

    protected SvgAccountItem() {}

    SvgAccountItem(UUID collectionId, String id, UUID ownerId, Instant now) {
        this.collectionId = collectionId;
        this.id = id;
        this.ownerId = ownerId;
        this.createdAt = now;
    }

    void upload(String name, byte[] content, String sha256) {
        this.name = name;
        this.content = content;
        this.sizeBytes = content.length;
        this.sha256 = sha256;
        this.committed = false;
    }

    String sha256() {
        return sha256;
    }

    int sizeBytes() {
        return sizeBytes;
    }

    public static class Key implements Serializable {
        private UUID collectionId;
        private String id;

        public Key() {}

        public Key(UUID collectionId, String id) {
            this.collectionId = collectionId;
            this.id = id;
        }

        @Override
        public boolean equals(Object o) {
            return o instanceof Key k && Objects.equals(collectionId, k.collectionId) && Objects.equals(id, k.id);
        }

        @Override
        public int hashCode() {
            return Objects.hash(collectionId, id);
        }
    }
}
