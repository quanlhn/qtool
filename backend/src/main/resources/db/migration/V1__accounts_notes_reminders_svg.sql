-- Feature 005: accounts, notes, reminders, in-web notifications, SVG collections (FR-01, FR-02, FR-03, FR-06).
CREATE TABLE app_user (
    id            uuid PRIMARY KEY,
    username      varchar(32)  NOT NULL UNIQUE CHECK (username ~ '^[a-z0-9._-]{3,32}$'),
    password_hash varchar(100) NOT NULL,
    created_at    timestamptz  NOT NULL
);

CREATE TABLE note (
    id          uuid PRIMARY KEY,
    owner_id    uuid          NOT NULL REFERENCES app_user (id) ON DELETE CASCADE,
    title       varchar(200)  NOT NULL,
    content     varchar       NOT NULL,
    search_text varchar       NOT NULL,
    version     bigint        NOT NULL,
    created_at  timestamptz   NOT NULL,
    updated_at  timestamptz   NOT NULL
);
CREATE INDEX note_owner_updated_idx ON note (owner_id, updated_at DESC);

CREATE TABLE reminder (
    id               uuid PRIMARY KEY,
    owner_id         uuid          NOT NULL REFERENCES app_user (id) ON DELETE CASCADE,
    title            varchar(200)  NOT NULL,
    content          varchar(2000) NOT NULL,
    local_due_at     timestamp     NOT NULL,
    time_zone        varchar(64)   NOT NULL,
    due_at           timestamptz   NOT NULL,
    status           varchar(16)   NOT NULL CHECK (status IN ('PENDING', 'DUE', 'COMPLETED')),
    schedule_version integer       NOT NULL,
    completed_at     timestamptz,
    created_at       timestamptz   NOT NULL,
    updated_at       timestamptz   NOT NULL
);
CREATE INDEX reminder_status_due_idx ON reminder (status, due_at);
CREATE INDEX reminder_owner_idx ON reminder (owner_id);

CREATE TABLE notification (
    id               uuid PRIMARY KEY,
    owner_id         uuid        NOT NULL REFERENCES app_user (id) ON DELETE CASCADE,
    reminder_id      uuid        NOT NULL REFERENCES reminder (id) ON DELETE CASCADE,
    schedule_version integer     NOT NULL,
    created_at       timestamptz NOT NULL,
    read_at          timestamptz,
    CONSTRAINT notification_once UNIQUE (reminder_id, schedule_version)
);
CREATE INDEX notification_owner_created_idx ON notification (owner_id, created_at DESC);

CREATE TABLE svg_collection (
    id         uuid PRIMARY KEY,
    owner_id   uuid        NOT NULL REFERENCES app_user (id) ON DELETE CASCADE,
    name       varchar(80) NOT NULL,
    updated_at timestamptz NOT NULL
);
CREATE INDEX svg_collection_owner_idx ON svg_collection (owner_id);

CREATE TABLE svg_account_item (
    collection_id uuid         NOT NULL REFERENCES svg_collection (id) ON DELETE CASCADE,
    id            varchar(64)  NOT NULL,
    owner_id      uuid         NOT NULL REFERENCES app_user (id) ON DELETE CASCADE,
    name          varchar(255) NOT NULL,
    size_bytes    integer      NOT NULL CHECK (size_bytes BETWEEN 1 AND 1048576),
    sha256        varchar(64)  NOT NULL CHECK (sha256 ~ '^[0-9a-f]{64}$'),
    content       bytea        NOT NULL,
    committed     boolean      NOT NULL,
    created_at    timestamptz  NOT NULL,
    PRIMARY KEY (collection_id, id)
);
CREATE INDEX svg_account_item_owner_idx ON svg_account_item (owner_id);
