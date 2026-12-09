# Contracts: Thông tin hàng ngày, push Firebase, Telegram

## API

Hợp đồng HTTP duy nhất là [docs/openapi.yaml](../../../docs/openapi.yaml) (FR-COM-11), tag `notification-settings`, `push`, `daily-info`. Mọi operation yêu cầu cookie `PT_SESSION`; thao tác thay đổi dữ liệu yêu cầu CSRF. Lỗi dùng `ApiError` chung.

| Operation | Mục đích | FR |
|---|---|---|
| `GET /api/notification-settings` | Kênh nhắc nhở + trạng thái Telegram/push | FR-02-R08, FR-COM-12/13 |
| `PUT /api/notification-settings` | Lưu kênh nhắc nhở (`reminderPush`, `reminderTelegram`); kênh chưa liên kết → 400 tại trường | FR-02-R08 |
| `POST /api/notification-settings/telegram/link` | Tạo mã một lần, trả `url` `https://t.me/<bot>?start=<mã>` + `expiresAt`; chưa cấu hình bot → 409 `CHANNEL_NOT_CONFIGURED` | FR-COM-12 |
| `DELETE /api/notification-settings/telegram` | Hủy liên kết | FR-COM-12 |
| `POST /api/notification-settings/test` | Gửi tin thử tới các kênh đã liên kết, trả kết quả từng kênh | FR-COM-15 |
| `GET /api/push/config` | Cấu hình web Firebase công khai (`configured=false` khi thiếu) | FR-COM-13/15 |
| `POST /api/push/devices` | Đăng ký token trình duyệt (upsert, chuyển chủ) | FR-COM-13 |
| `POST /api/push/devices/unregister` | Gỡ token của chính tài khoản (không có → vẫn 204) | FR-COM-13 |
| `GET /api/daily-info` | Cài đặt bản tin (mặc định nếu chưa có) | FR-17-D01 |
| `PUT /api/daily-info` | Lưu cài đặt, trả `nextRunAt` | FR-17-D02–D04 |
| `POST /api/daily-info/send-now` | Gửi thử bản tin theo cài đặt đã lưu, trả `text` + kết quả | FR-17-D06 |

Mã lỗi mới: 409 `CHANNEL_NOT_CONFIGURED`. Còn lại theo feature 005 (`VALIDATION_FAILED`, `UNAUTHENTICATED`, `CSRF_REJECTED`, `NOT_FOUND`).

## Tin gửi ra ngoài

| Kênh | Nhắc nhở (FR-02-R09) | Bản tin (FR-17-F01) | Tin thử |
|---|---|---|---|
| Telegram `sendMessage` | `⏰ Nhắc nhở: <tiêu đề>\nĐến hạn <dd/MM/yyyy HH:mm> (<múi giờ>)` | văn bản bản tin ≤ 4.000 ký tự | `Tin thử từ Personal Toolbox.` |
| FCM data `webpush` | `title`=`Nhắc nhở: <tiêu đề>`, `body`=giờ hạn, `link`=`/tools/reminders/<id>` | `title`=`Thông tin hàng ngày – dd/MM`, `body`=tóm tắt ≤ 200 ký tự, `link`=`/tools/daily-info` | `link`=`/settings/notifications` |

## Frontend: route và danh mục

| URL | Truy cập | Ghi chú |
|---|---|---|
| `/tools/daily-info` | `authGuard` | catalog FR-17 `Ready`, `ToolAccess.Authenticated`, tên "Thông tin hàng ngày" |
| `/settings/notifications` | `authGuard` | không thuộc catalog; liên kết từ header (đã đăng nhập), trang Nhắc nhở, trang Thông tin hàng ngày |
| `/push-sw.js` | tệp tĩnh | service worker scope `/` |

Sau feature: 17 mục `Ready`, 0 `Unavailable`. `PRIVATE_PREFIXES` thêm `/tools/daily-info`, `/settings`.

localStorage mới: `pt-push-token` (token FCM của trình duyệt này, xóa khi tắt push/đăng xuất).
