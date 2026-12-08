# Implementation Plan: Tài khoản, ghi chú, nhắc nhở và đồng bộ bộ SVG (FR-01 phần tài khoản, FR-02, FR-03, FR-06 phần tài khoản)

**Branch**: `main` (không tạo/chuyển nhánh; setup-plan trả `BRANCH=005-accounts-sync` theo tên thư mục feature) | **Date**: 2026-12-08 | **Spec**: [spec.md](spec.md)
**Input**: `specs/005-accounts-sync/spec.md`. Quy tắc nghiệp vụ, giới hạn và nghiệm thu nằm trong spec (FR-01-A…, FR-02-R…, FR-03-G…, FR-06-S…, FR-COM-08–11); plan chỉ ghi cách làm và cách kiểm tra.
**Status**: Đã triển khai; kết quả ở [validation.md](validation.md).

## Summary

Backend Spring Boot thêm xác thực username/mật khẩu (JWT trong cookie HttpOnly + CSRF), ghi chú có phiên bản, nhắc nhở có job tạo thông báo không trùng, hộp thông báo trong web và đồng bộ bộ SVG lặp an toàn; schema bằng Flyway V1 trên PostgreSQL. Frontend thêm tầng service-core HTTP, trạng thái phiên, trang Đăng nhập/Đăng ký, vùng tài khoản và chuông thông báo ở header, trang Ghi chú, Nhắc nhở, thao tác Lưu vào tài khoản trong thư viện SVG và trang xem bộ trong tài khoản. Catalog chuyển FR-02/FR-03 sang `Ready` (16/1). Push FCM/Telegram để đợt sau.

## Technical Context

**Language/Version**: Java 17 (chạy được trên JDK 17+), Spring Boot 3.5.x; TypeScript 5.9 strict, Angular 21.2 standalone/OnPush.
**Primary Dependencies**: Thêm `spring-boot-starter-security`, `spring-boot-starter-oauth2-resource-server` (Nimbus JOSE cho JWT HS256). Test: `spring-security-test`, `io.zonky.test:embedded-database-spring-test` 2.8.0 + BOM `embedded-postgres-binaries-bom` 18.7.0. Frontend không thêm package: `HttpClient` của Angular (`provideHttpClient(withXsrfConfiguration…)`), Nebular hiện có. Lý do và phương án loại ở [research.md](research.md).
**Storage**: PostgreSQL (6 bảng, [data-model.md](data-model.md)); `ddl-auto=validate`. Frontend: localStorage chỉ giữ liên kết ID bộ (`pt-svg-link:<userId>`); dữ liệu riêng không vào IndexedDB/localStorage (FR-06-S06).
**Testing**: JUnit 5 + MockMvc + PostgreSQL nhúng cho mọi nghiệm thu API, ownership chéo, xung đột, job nhắc với `Clock` giả. Vitest/jsdom cho service/management frontend (HttpTestingController). Chrome CDP `accounts-browser.mjs` với backend `spring-boot:test-run`. Thủ công: bàn phím, 360 px, hai profile Chrome, 500 SVG, đóng web qua giờ hạn.
**Target Platform**: Máy chủ JVM + PostgreSQL; trình duyệt hiện đại, Chrome desktop để nghiệm thu.
**Project Type**: Web app monorepo (`backend/` + `frontend/`), cùng origin `/api`.
**Performance Goals**: Thông báo hiện ≤ 60 s sau hạn khi web mở (job 15 s + poll 30 s); lưu 500 SVG ~10 KB hoàn tất trong vài chục giây trên mạng LAN; danh sách 2.000 ghi chú trả < 1 s.
**Constraints**: Không log mật khẩu/token/nội dung (FR-COM-09); `Cache-Control: no-store` cho API riêng; nội dung SVG từ máy chủ không bao giờ được render trực tiếp; shell frontend không import code tính năng ngoài auth/notification nhẹ; ngân sách bundle 1,1 MB cảnh báo / 1,5 MB lỗi.
**Scale/Scope**: 22 endpoint; 6 route frontend mới; ≤ 2.000 ghi chú, 1.000 nhắc, 2.000 mục/50 MiB SVG mỗi tài khoản.

## Constitution Check

Gate trước Phase 0: PASS (hai điểm AGENTS.md cấm tự chọn đã được chủ dự án chốt: username, thông báo trong web; SRS và CODING-PRINCIPLES đã cập nhật). Gate sau Phase 1: PASS (thiết kế, chưa phải kết quả chạy).

| Nguyên tắc | Áp dụng |
|---|---|
| I — URL/danh mục | `/tools/notes`, `/tools/reminders` vào catalog với `ToolAccess.Authenticated`; `/login?returnUrl=` nhớ đích nội bộ (FR-01-A04); trang bộ tài khoản có URL riêng. |
| II — Cục bộ | Tiện ích cục bộ không đổi; SVG chỉ gửi khi bấm Lưu vào tài khoản; bản cục bộ chỉ được đọc, không bị sửa trong lúc lưu (FR-06-S02/S03). Browser suite cũ vẫn khẳng định trang cục bộ không gửi nội dung nhập; chỉ cho phép `/api/auth/me` và `/api/notifications` (không mang nội dung). |
| III — Quyền sở hữu | Danh tính chỉ từ JWT cookie đã kiểm chữ ký; mọi truy vấn repository có `owner_id = :currentUser`; tài nguyên người khác → 404. Test tích hợp hai tài khoản cho note, reminder, notification, svg (FR-COM-08). Đăng xuất xóa state; không có push nên không cần gỡ liên kết push đợt này. |
| IV — Bàn phím | Form có nhãn, lỗi gắn trường; chuông thông báo là nút + popover điều hướng bằng Tab/Esc; xung đột ghi chú dùng nút; kiểm tra thủ công. |
| V — Nghiệm thu | Mọi AC có test backend và/hoặc frontend/browser theo ma trận [quickstart.md](quickstart.md); phần không tự động được ghi NOT RUN/thủ công. |
| VI — FR/SRS | SRS đã thêm FR-01-A01–A09 và phạm vi FR-02/03/06 đợt 4; OpenAPI là hợp đồng duy nhất; task dẫn mã FR. |

Technical Constraints: backend theo tính năng, controller dùng DTO (record), service, repository; migration có phiên bản; OpenAPI cập nhật cùng thay đổi. Không ngoại lệ, không cần Complexity Tracking.

## Project Structure

### Documentation (this feature)

```text
specs/005-accounts-sync/
  spec.md, checklists/requirements.md
  plan.md, research.md, data-model.md, quickstart.md
  contracts/README.md          # trỏ docs/openapi.yaml + route/state frontend
docs/openapi.yaml              # hợp đồng API (FR-COM-11)
```

### Source Code — phần cần đổi

```text
backend/
  pom.xml                                   # + security, oauth2-resource-server; test: spring-security-test, zonky
  src/main/resources/application.yaml       # app.jwt.secret=${JWT_SECRET:}, app.cookie.secure=${COOKIE_SECURE:false}
  src/main/resources/db/migration/V1__accounts_notes_reminders_svg.sql
  src/main/java/com/personaltoolbox/
    common/        ApiError, ApiException (+ NotFound/Conflict/Quota), GlobalExceptionHandler, TextNormalizer, NoStoreFilter
    security/      SecurityConfig, CookieBearerTokenResolver, JwtService, CurrentUser, CsrfCookieFilter, JSON 401/403 handlers
    auth/          AuthController, AuthService, UserAccount, UserAccountRepository, dto
    note/          NoteController, NoteService, Note, NoteRepository, dto
    reminder/      ReminderController, ReminderService, ReminderScheduler, Reminder, ReminderRepository, dto
    notification/  NotificationController, NotificationService, Notification, NotificationRepository, dto
    svg/           SvgCollectionController, SvgSyncService, SvgCollection, SvgAccountItem, repositories, dto
    ToolboxApplication.java                 # @EnableScheduling; bean Clock
  src/test/java/com/personaltoolbox/
    TestToolboxApplication.java             # app + PostgreSQL nhúng cho e2e
    support/ApiTestSupport.java             # đăng ký/đăng nhập, lấy cookie + CSRF
    auth/AuthApiTests, note/NoteApiTests, reminder/ReminderApiTests (+ scheduler), svg/SvgSyncApiTests, OwnershipApiTests
frontend/src/app/
  app.config.ts                             # provideHttpClient(withInterceptors([authExpiryInterceptor]))
  app.routes.ts                             # login, register, notes(+/:id), reminders(+/:id), svg-library/account/:collectionId
  core/api/        api-client.service.ts (ApiError, xử lý 401 qua onUnauthorized, thử lại một lần khi CSRF bị từ chối)
  core/auth/       auth.management.ts, auth.guard.ts, return-url.ts
  core/catalog/tool-catalog.ts              # FR-02, FR-03 Ready + route (16/1)
  features/auth/   auth-page.component.ts (/login và /register theo route data)
  layout/header-account.component.ts        # vùng tài khoản + chuông + lỗi kết nối
  features/notes/  notes-page, note-editor, notes.service.ts, notes.management.ts
  features/reminders/ reminders-page, reminder-form, reminders.service.ts, reminders.management.ts, time-zone.ts
  features/notifications/ notification-bell.component.ts, notifications.service.ts, notifications.management.ts
  features/svg-library/
    sync/          svg-sync.service.ts, svg-sync.management.ts, svg-link.store.ts
    account/       svg-account-collection-page.component.ts (dùng lại svg-safety + raster + filter)
    svg-library-page.component.*            # nút Lưu vào tài khoản + tiến độ + danh sách bộ tài khoản
  layout/app-layout.component.html          # vùng tài khoản + chuông trong header; sidebar tự cập nhật từ catalog
frontend/scripts/
  serve-dist.mjs                            # API_ORIGIN proxy, ngược lại 503 JSON cho /api/*
  tools-browser.mjs, utilities-browser.mjs, browser-smoke.mjs   # kỳ vọng 16/1, popup Telegram, cho phép /api/auth/me + /api/notifications
  accounts-browser.mjs                      # MỚI: npm run test:accounts:browser
README.md, frontend/README.md, backend/README.md (nếu có)
```

**Structure Decision**: Backend package-per-feature `controller → service → repository` (CLAUDE.md, CODING-PRINCIPLES §2). Frontend `component → *.management.ts → *.service.ts → core/api` (CODING-PRINCIPLES §7). Tái sử dụng `app-tool-page`, `app-error-message`, `ConfirmationService`, `SvgSafetyService`/`SvgRasterService`, `normalizeCatalogText`, mẫu `canLeave()`.

## Phase 0 — Research

[research.md](research.md): R1–R11 (JWT cookie, CSRF SPA, BCrypt, phiên bản ghi chú, tìm không dấu, lịch nhắc không trùng, polling thông báo, đồng bộ SVG lặp an toàn, không lộ dữ liệu sau đăng xuất, PostgreSQL nhúng, tầng frontend). Không còn NEEDS CLARIFICATION.

## Phase 1 — Design & Contracts

- [data-model.md](data-model.md): bảng, ràng buộc, chuyển trạng thái, model frontend.
- [docs/openapi.yaml](../../docs/openapi.yaml) + [contracts/README.md](contracts/README.md): 22 operation, mã lỗi, route/state frontend.
- [quickstart.md](quickstart.md): lệnh chạy và ma trận AC → loại test.

### Trình tự để bước tasks phân rã

1. Nền backend: phụ thuộc, migration V1, security (JWT cookie, CSRF, 401/403 JSON), lỗi chung, test support với PostgreSQL nhúng.
2. US1 backend + frontend nền (api-client, auth, guard, login/register, header) → MVP phiên.
3. US2 ghi chú (backend → frontend). 4. US3 nhắc nhở + job + thông báo (backend → frontend chuông). 5. US4 đồng bộ SVG (backend → frontend sync + trang xem).
6. Catalog 16/1, serve-dist, sửa 3 browser suite cũ, viết accounts-browser.
7. Build, test, browser suite; ghi `validation.md`, README.

Không có `.specify/extensions.yml`, nên không có hook trước/sau plan.
