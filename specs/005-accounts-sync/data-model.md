# Data Model: Tài khoản, ghi chú, nhắc nhở và đồng bộ bộ SVG

Quy tắc nghiệp vụ theo [spec.md](spec.md). Schema tạo bằng Flyway `V1__accounts_notes_reminders_svg.sql`; Hibernate chỉ `validate`. Mọi ID là UUID; thời điểm là `timestamptz` (UTC). Enum đi qua API dùng cùng giá trị chuỗi ở Java, TypeScript và OpenAPI.

| Bảng / thực thể | Trường | Ràng buộc | Nguồn |
|---|---|---|---|
| `app_user` / `UserAccount` | `id`, `username`, `password_hash`, `created_at` | `username` UNIQUE, `^[a-z0-9._-]{3,32}$`; không lưu email | FR-01-A01 |
| `note` / `Note` | `id`, `owner_id`→`app_user`, `title`, `content`, `search_text`, `version`, `created_at`, `updated_at` | `title` 1–200 sau trim; `content` ≤ 100.000; `version` tăng mỗi lần lưu; ≤ 2.000 dòng mỗi owner; index `(owner_id, updated_at desc)` | FR-03-G01–G06 |
| `reminder` / `Reminder` | `id`, `owner_id`, `title`, `content`, `local_due_at` (timestamp không múi giờ), `time_zone`, `due_at` (UTC), `status`, `schedule_version`, `completed_at`, `created_at`, `updated_at` | `title` 1–200; `content` ≤ 2.000; `status` ∈ `PENDING`/`DUE`/`COMPLETED`; ≤ 1.000 mỗi owner; index `(status, due_at)` | FR-02-R01–R06 |
| `notification` / `Notification` | `id`, `owner_id`, `reminder_id`→`reminder` ON DELETE CASCADE, `schedule_version`, `created_at`, `read_at` | UNIQUE `(reminder_id, schedule_version)`; index `(owner_id, created_at desc)` | FR-02-R03/R05/R07 |
| `svg_collection` / `SvgAccountCollection` | `id` (client), `owner_id`, `name`, `updated_at` | `name` 1–80 sau trim | FR-06-S03/S05 |
| `svg_account_item` / `SvgAccountItem` | `id` (= ID mục cục bộ), `collection_id`→`svg_collection` ON DELETE CASCADE, `owner_id`, `name`, `size_bytes`, `sha256` (varchar 64 hex), `content` (bytea), `committed`, `created_at` | PK `(collection_id, id)`; `size_bytes` 1–1.048.576; tổng theo owner ≤ 52.428.800 byte và ≤ 2.000 mục | FR-06-S04/S07 |

## Chuyển trạng thái

- **Reminder.status**: tạo → `PENDING`; job khi `due_at ≤ now` → `DUE` (kèm một `notification` cho `schedule_version` hiện tại); `PENDING`/`DUE` → Hoàn tất → `COMPLETED`; sửa hạn (giờ mới ở tương lai) từ bất kỳ trạng thái → `PENDING` với `schedule_version + 1`. Xóa → xóa dòng và thông báo.
- **Notification**: tạo khi đến hạn với `read_at = null` → đánh dấu đã đọc → `read_at = now`.
- **SvgAccountItem.committed**: PUT mục mới → `false`; commit có ID đó → `true`; commit không có ID đó → xóa dòng. PUT lại mục đã có cùng sha256 → không đổi.
- **Session (frontend `AuthState.status`)**: `unknown` →(`/me` 200)→ `authenticated`; →(401)→ `guest`; →(lỗi mạng/5xx)→ `error` (Thử lại → `unknown`). Đăng nhập/đăng ký → `authenticated`; đăng xuất hoặc 401 từ API riêng → `guest`.

## Model frontend

- `SessionUser {userId, username, expiresAt}`; `AuthState {status: 'unknown'|'authenticated'|'guest'|'error', user?: SessionUser}`.
- `NoteSummary {id, title, updatedAt}`; `Note {id, title, content, version, updatedAt}`; `NoteEditorState {mode: 'new'|'edit', draft, base?: Note, dirty, saveStatus: 'idle'|'saving'|'saved'|'error'|'conflict', conflict?: Note}`.
- `Reminder {id, title, content, localDueAt, timeZone, dueAt, status: 'PENDING'|'DUE'|'COMPLETED', scheduleVersion}`.
- `NotificationItem {id, reminderId, reminderTitle, dueAt, createdAt, read}`; `NotificationInbox {unreadCount, items}`.
- `SvgSyncState {status: 'idle'|'preparing'|'uploading'|'committing'|'saved'|'error'|'quota', uploaded, total, failedItems[]}`; `AccountCollection {id, name, itemCount, totalBytes, updatedAt}`; `AccountItem {id, name, sizeBytes, sha256}`.
