package com.personaltoolbox.svg;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import java.time.Instant;
import java.util.UUID;

@Entity
@Table(name = "svg_collection")
public class SvgCollection {
    @Id
    private UUID id;

    @Column(name = "owner_id", nullable = false)
    private UUID ownerId;

    @Column(nullable = false, length = 80)
    private String name;

    @Column(name = "updated_at", nullable = false)
    private Instant updatedAt;

    protected SvgCollection() {}

    SvgCollection(UUID id, UUID ownerId, String name, Instant now) {
        this.id = id;
        this.ownerId = ownerId;
        this.name = name;
        this.updatedAt = now;
    }

    void committed(String name, Instant now) {
        this.name = name;
        this.updatedAt = now;
    }

    public UUID getId() {
        return id;
    }

    public UUID getOwnerId() {
        return ownerId;
    }

    public String getName() {
        return name;
    }

    public Instant getUpdatedAt() {
        return updatedAt;
    }
}
