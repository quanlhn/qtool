# Contracts: Tài khoản, ghi chú, nhắc nhở và đồng bộ bộ SVG

## API

Hợp đồng HTTP duy nhất là [docs/openapi.yaml](../../../docs/openapi.yaml) (FR-COM-11): cookie `PT_SESSION`, header CSRF `X-XSRF-TOKEN`, schema lỗi `ApiError {code, message, fieldErrors}` và ví dụ cho từng operation. Không chép lại ở đây để tránh lệch.

Quy ước chung:

| Tình huống | Mã HTTP | `code` |
|---|---|---|
| Dữ liệu sai, lỗi theo trường | 400 | `VALIDATION_FAILED` |
| Thiếu/sai/hết hạn phiên | 401 | `UNAUTHENTICATED` (đăng nhập sai: `INVALID_CREDENTIALS`) |
| Thiếu/sai CSRF | 403 | `CSRF_REJECTED` |
| Không có hoặc của tài khoản khác | 404 | `NOT_FOUND` |
| Username đã dùng / phiên bản cũ / mục chưa tải | 409 | `USERNAME_TAKEN` / `VERSION_CONFLICT` / `ITEMS_MISSING` |
| Vượt hạn mức | 422 | `QUOTA_EXCEEDED` |
| Lỗi máy chủ | 500 | `INTERNAL_ERROR` (không kèm chi tiết) |

## Frontend: route và danh mục

| URL | Truy cập | Ghi chú |
|---|---|---|
| `/login?returnUrl=<đường dẫn nội bộ>` | công khai | không thuộc catalog; `returnUrl` chỉ nhận chuỗi bắt đầu bằng `/` và không bắt đầu bằng `//` |
| `/register?returnUrl=…` | công khai | như trên |
| `/tools/notes`, `/tools/notes/new`, `/tools/notes/:id` | `authGuard` | catalog FR-03 `Ready`, `ToolAccess.Authenticated` |
| `/tools/reminders`, `/tools/reminders/:id` | `authGuard` | catalog FR-02 `Ready`, `ToolAccess.Authenticated`; `:id` là đích của thông báo |
| `/tools/svg-library/account/:collectionId` | `authGuard` | trang xem bộ trong tài khoản, không thuộc catalog (mở từ thư viện SVG) |

Sau feature: 16 mục `Ready`, 1 mục `Unavailable` (FR-17). Sidebar/home/search đọc cùng catalog; mục `Authenticated` hiển thị nhãn "Yêu cầu đăng nhập" (FR-01-A09).

## Frontend: trạng thái phiên

`AuthManagement` (signal, singleton):

- `state(): {status: 'unknown'|'authenticated'|'guest'|'error', user?: SessionUser}`
- `ready(): Promise<void>` — xong lần `GET /api/auth/me` đầu tiên (hoặc lần Thử lại).
- `login(credentials)`, `register(credentials)`, `logout()`, `retry()`, `expire()` (do interceptor gọi khi API riêng trả 401).

Khóa localStorage duy nhất của feature: `pt-svg-link:<userId>` → `{[localCollectionId]: accountCollectionId}` (chỉ ID).
