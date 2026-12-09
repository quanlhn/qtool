package com.personaltoolbox.channel;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import java.time.Instant;
import java.util.UUID;

/** One browser that enabled push for an account (FR-COM-13). The token identifies the browser, not the session. */
@Entity
@Table(name = "push_device")
public class PushDevice {
    @Id
    private UUID id;

    @Column(name = "owner_id", nullable = false)
    private UUID ownerId;

    @Column(nullable = false, unique = true, length = 512)
    private String token;

    @Column(name = "created_at", nullable = false)
    private Instant createdAt;

    @Column(name = "updated_at", nullable = false)
    private Instant updatedAt;

    protected PushDevice() {}

    public PushDevice(UUID ownerId, String token, Instant now) {
        this.id = UUID.randomUUID();
        this.ownerId = ownerId;
        this.token = token;
        this.createdAt = now;
        this.updatedAt = now;
    }

    /** Same browser, new account: the previous account stops receiving here. */
    void assignTo(UUID owner, Instant now) {
        this.ownerId = owner;
        this.updatedAt = now;
    }

    public String getToken() {
        return token;
    }
}
