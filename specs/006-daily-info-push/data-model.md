# Data Model: Thông tin hàng ngày, push Firebase, Telegram

Quy tắc nghiệp vụ theo [spec.md](spec.md). Migration `V2__notification_channels_daily_digest.sql` (không sửa V1). Thời điểm `timestamptz` UTC. Enum qua API dùng cùng chuỗi ở Java, TypeScript, OpenAPI.

| Bảng / thực thể | Trường | Ràng buộc | Nguồn |
|---|---|---|---|
| `notification_settings` / `NotificationSettings` | `owner_id` PK→`app_user` ON DELETE CASCADE, `reminder_push`, `reminder_telegram`, `telegram_chat_id` (bigint), `telegram_link_code` (varchar 64), `telegram_link_expires_at`, `updated_at` | `telegram_chat_id` UNIQUE; `telegram_link_code` UNIQUE; tạo lười khi đọc lần đầu | FR-COM-12, FR-02-R08 |
| `push_device` / `PushDevice` | `id`, `owner_id`→`app_user` CASCADE, `token` (varchar 512), `created_at`, `updated_at` | `token` UNIQUE, 1–512 ký tự; index `owner_id` | FR-COM-13 |
| `notification` (005, thêm cột) | `delivery_pending` boolean NOT NULL DEFAULT false | index một phần `WHERE delivery_pending` | FR-02-R09 |
| `daily_digest` / `DailyDigest` | `owner_id` PK→`app_user` CASCADE, `enabled`, `include_news`, `include_weather`, `include_calendar`, `include_today`, `news_language` (`vi`/`en`), `news_topics` (chuỗi enum cách nhau dấu phẩy, 1–3), `city` (enum), `days_of_week` (smallint bitmask, bit 0 = Thứ Hai, 1–127), `send_time` (time), `time_zone`, `via_push`, `via_telegram`, `next_run_at`, `last_sent_at`, `updated_at` | `next_run_at` null khi tắt; index một phần `(next_run_at) WHERE enabled` | FR-17-D01–D05 |

## Enum

- `NewsTopic`: `LATEST`, `WORLD`, `BUSINESS`, `TECHNOLOGY`, `SCIENCE`, `HEALTH`, `SPORTS`, `ENTERTAINMENT`.
- `NewsLanguage`: `vi`, `en`.
- `City`: `HA_NOI`, `HO_CHI_MINH`, `DA_NANG`, `HAI_PHONG`, `CAN_THO`, `HUE`, `NHA_TRANG`, `DA_LAT`, `VINH`, `QUY_NHON` (tên tiếng Việt + tọa độ trong backend).
- `ChannelResult.status`: `SENT`, `FAILED`, `NOT_LINKED`, `NOT_CONFIGURED`; `channel`: `TELEGRAM`, `PUSH`.

## Chuyển trạng thái

- **Telegram link**: `chat_id=null` →(tạo mã)→ có `link_code` + hạn →(`/start` đúng mã, chưa hết hạn)→ `chat_id` = chat, mã xóa; chat đó bị gỡ khỏi tài khoản khác nếu có →(Hủy liên kết hoặc 403 khi gửi)→ `chat_id=null`. Khi hủy/bị chặn: `reminder_telegram` và `daily_digest.via_telegram` giữ nguyên lựa chọn nhưng không gửi (kênh coi như chưa liên kết; lưu lại cài đặt sẽ báo lỗi).
- **PushDevice**: đăng ký token mới → tạo; token đã có → cập nhật `owner_id`, `updated_at`; gỡ/đăng xuất/FCM báo không hợp lệ → xóa.
- **Notification.delivery_pending**: tạo khi đến hạn = true → dispatcher nhận = false (rồi gửi).
- **DailyDigest.next_run_at**: lưu khi bật → lần kế tiếp sau `now`; job nhận → lần kế tiếp sau `now` (`last_sent_at=now` nếu đã gửi); tắt → null.

## Model frontend

- `NotificationSettings {reminderPush, reminderTelegram, telegram: {configured, linked, botUsername}, push: {configured, deviceCount}}`.
- `TelegramLink {url, expiresAt}`; `PushConfig {configured, apiKey, projectId, messagingSenderId, appId, vapidKey}`.
- `ChannelResult {channel: 'TELEGRAM'|'PUSH', status: 'SENT'|'FAILED'|'NOT_LINKED'|'NOT_CONFIGURED'}`.
- `DailyDigestSettings {enabled, includeNews, includeWeather, includeCalendar, includeToday, newsLanguage, newsTopics[], city, daysOfWeek: number[] (1=Thứ Hai…7=Chủ nhật), sendTime 'HH:mm', timeZone, viaPush, viaTelegram, nextRunAt?, lastSentAt?}`.
- `PushState` (trình duyệt này): `'unsupported'|'denied'|'off'|'on'|'busy'`; localStorage `pt-push-token`.
