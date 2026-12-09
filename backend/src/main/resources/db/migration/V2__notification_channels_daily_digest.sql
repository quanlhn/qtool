-- Feature 006: Telegram/push channels, reminder delivery, daily digest (FR-02-R08/R09, FR-17, FR-COM-12/13).
CREATE TABLE notification_settings (
    owner_id                 uuid PRIMARY KEY REFERENCES app_user (id) ON DELETE CASCADE,
    reminder_push            boolean     NOT NULL,
    reminder_telegram        boolean     NOT NULL,
    telegram_chat_id         bigint UNIQUE,
    telegram_link_code       varchar(64) UNIQUE,
    telegram_link_expires_at timestamptz,
    updated_at               timestamptz NOT NULL
);

CREATE TABLE push_device (
    id         uuid PRIMARY KEY,
    owner_id   uuid         NOT NULL REFERENCES app_user (id) ON DELETE CASCADE,
    token      varchar(512) NOT NULL UNIQUE,
    created_at timestamptz  NOT NULL,
    updated_at timestamptz  NOT NULL
);
CREATE INDEX push_device_owner_idx ON push_device (owner_id);

ALTER TABLE notification ADD COLUMN delivery_pending boolean NOT NULL DEFAULT false;
CREATE INDEX notification_delivery_pending_idx ON notification (created_at) WHERE delivery_pending;

CREATE TABLE daily_digest (
    owner_id         uuid PRIMARY KEY REFERENCES app_user (id) ON DELETE CASCADE,
    enabled          boolean      NOT NULL,
    include_news     boolean      NOT NULL,
    include_weather  boolean      NOT NULL,
    include_calendar boolean      NOT NULL,
    include_today    boolean      NOT NULL,
    news_language    varchar(2)   NOT NULL CHECK (news_language IN ('vi', 'en')),
    news_topics      varchar(200) NOT NULL,
    city             varchar(32)  NOT NULL,
    days_of_week     smallint     NOT NULL CHECK (days_of_week BETWEEN 1 AND 127),
    send_time        time         NOT NULL,
    time_zone        varchar(64)  NOT NULL,
    via_push         boolean      NOT NULL,
    via_telegram     boolean      NOT NULL,
    next_run_at      timestamptz,
    last_sent_at     timestamptz,
    updated_at       timestamptz  NOT NULL
);
CREATE INDEX daily_digest_due_idx ON daily_digest (next_run_at) WHERE enabled;
