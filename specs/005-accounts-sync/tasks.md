# Tasks: Tài khoản, ghi chú, nhắc nhở và đồng bộ bộ SVG

**Status**: 25/26 tasks. T026 (kiểm tra thủ công) để người dùng thực hiện; kết quả tự động và mục NOT RUN ở [validation.md](validation.md). Lệch so với mô tả: T001 không chạy baseline riêng (build/test cuối ghi ở validation); interceptor 401 nằm trong `ApiClient.onUnauthorized` thay vì file interceptor riêng; header/notification dùng component `layout/header-account.component.ts`; trang Đăng nhập/Đăng ký là một component `features/auth/auth-page.component.ts`.

Input: [plan.md](plan.md), [spec.md](spec.md), [data-model.md](data-model.md), [research.md](research.md), [contracts/README.md](contracts/README.md), [docs/openapi.yaml](../../docs/openapi.yaml), [quickstart.md](quickstart.md). Mỗi phase là một kết quả nghiệm thu được. Kỳ vọng cụ thể nằm ở AC trong spec và ma trận trong quickstart; task chỉ dẫn mã. Không có `.specify/extensions.yml`, nên không có hook.

Quy ước chung (không nhắc lại): backend mỗi endpoint đúng operation trong openapi.yaml, truy vấn luôn lọc `owner_id` theo người dùng của phiên, tài nguyên của người khác → 404 (FR-COM-08), lỗi trả `ApiError` (FR-COM-09); frontend mỗi trang dùng `app-tool-page`, lỗi trường `aria-invalid` + `aria-describedby` + `role="alert"`, `app-error-message` + Thử lại, trạng thái rỗng/đang tải (FR-COM-10).

## Phase 1: Setup

- [X] T001 Baseline: `./mvnw.cmd verify` (backend/), `npm run build`, `npm test -- --watch=false` (frontend/); ghi vào specs/005-accounts-sync/validation.md (tạo mới). Phụ thuộc: không.

## Phase 2: Foundation (chặn mọi story)

- [X] T002 backend/pom.xml: thêm security, oauth2-resource-server; test: spring-security-test, zonky + BOM binaries (research R1, R10). Phụ thuộc: T001.
- [X] T003 backend/src/main/resources/db/migration/V1__accounts_notes_reminders_svg.sql theo data-model.md; application.yaml thêm `app.jwt.secret`, `app.cookie.secure`. Phụ thuộc: T002.
- [X] T004 backend `common/` (ApiError, ApiException, GlobalExceptionHandler, TextNormalizer + test, no-store) và `security/` (SecurityConfig, JwtService, CookieBearerTokenResolver, CurrentUser, CSRF SPA, 401/403 JSON) theo R1/R2/R9; ToolboxApplication bật scheduling + bean Clock. Phụ thuộc: T003.
- [X] T005 backend test support: TestToolboxApplication, ApiTestSupport (đăng ký, cookie, CSRF) chạy với PostgreSQL nhúng. Phụ thuộc: T004.
- [X] T006 frontend `core/api/` (api-client, ApiError, interceptor 401) + `provideHttpClient` trong app.config.ts; spec với HttpTestingController (R11). Phụ thuộc: T001.

## Phase 3: US1 (P1) — Tài khoản và phiên 🎯 MVP

- [X] T007 [US1] Test trước: backend AuthApiTests cho FR-01-A01–A03, A05 (cookie HttpOnly, hạn +1 tháng UTC kể cả 31/01, `/me`, token sai), A06 (CSRF thiếu → 403, logout xóa cookie). Phụ thuộc: T005.
- [X] T008 [US1] backend `auth/` (UserAccount, repository, AuthService BCrypt + băm giả, AuthController). Phụ thuộc: T007.
- [X] T009 [US1] frontend `core/auth/` (auth.service, auth.management, auth.guard, return-url) + spec (`safeReturnUrl`, guard chờ ready, trạng thái error). Phụ thuộc: T006.
- [X] T010 [US1] frontend `features/auth/` login/register page; route `/login`, `/register`; vùng tài khoản trong layout header (FR-01-A08) + lỗi kết nối có Thử lại (A07). Phụ thuộc: T009.

## Phase 4: US2 (P1) — Ghi chú

- [X] T011 [US2] Test trước: backend NoteApiTests (CRUD, tìm không dấu, ký tự `%`/`_`, 409 + current, ghi đè, giới hạn, ownership). Phụ thuộc: T008.
- [X] T012 [US2] backend `note/`. Phụ thuộc: T011.
- [X] T013 [US2] frontend `features/notes/` service + management (spec: dirty, conflict giữ nháp, lỗi giữ nháp, xóa sau xác nhận) + page danh sách/tìm/editor; route `/tools/notes`, `/tools/notes/:id` với authGuard + canLeave; catalog FR-03 Ready. Phụ thuộc: T010, T012.

## Phase 5: US3 (P2) — Nhắc nhở và thông báo trong web

- [X] T014 [US3] Test trước: backend ReminderApiTests (múi giờ, DST gap, quá khứ, sắp xếp, hoàn tất, sửa hạn → version, xóa), scheduler với Clock giả (đúng 1 thông báo khi chạy lại, hoàn tất/xóa trước hạn không tạo), NotificationApiTests (50 mới nhất, đọc, đọc tất cả, ownership). Phụ thuộc: T008.
- [X] T015 [US3] backend `reminder/` + `notification/` + ReminderScheduler. Phụ thuộc: T014.
- [X] T016 [US3] frontend `features/reminders/` (service, management, page hai phần, form múi giờ mặc định thiết bị); route `/tools/reminders`, `/tools/reminders/:id`; catalog FR-02 Ready. Phụ thuộc: T010, T015.
- [X] T017 [US3] frontend `features/notifications/` (management poll 30 s khi tab hiển thị + visibilitychange, chuông trong header, đánh dấu đã đọc) + spec. Phụ thuộc: T016.

## Phase 6: US4 (P2) — Lưu bộ SVG vào tài khoản

- [X] T018 [US4] Test trước: backend SvgSyncApiTests (PUT bộ, PUT mục lặp/sha sai/quá cỡ/không phải SVG, commit thiếu/bỏ mục/đổi tên, hạn mức, content header, ownership). Phụ thuộc: T008.
- [X] T019 [US4] backend `svg/`. Phụ thuộc: T018.
- [X] T020 [US4] frontend `features/svg-library/sync/` (service, management: bỏ qua sha đã có, tiến độ, lỗi từng mục, quota, link store) + spec; nút Lưu vào tài khoản và danh sách bộ tài khoản trong thư viện (FR-06-S01/S02/S05). Phụ thuộc: T010, T019.
- [X] T021 [US4] frontend trang `/tools/svg-library/account/:collectionId` (lưới, lọc, xem trước qua SvgSafety + raster, tải xuống). Phụ thuộc: T020.

## Phase 7: Polish & kiểm chứng

- [X] T022 OwnershipApiTests gom kịch bản B truy cập dữ liệu A cho cả 4 loại; kiểm log không chứa mật khẩu/sentinel (FR-COM-08/09). Phụ thuộc: T012, T015, T019.
- [X] T023 frontend/scripts/serve-dist.mjs (`API_ORIGIN` proxy, 503 JSON); sửa tools-browser.mjs, utilities-browser.mjs, browser-smoke.mjs cho 16/1, popup Telegram, cho phép `/api/auth/me` + `/api/notifications`; catalog-search.spec và header search spec 16. Phụ thuộc: T013, T016.
- [X] T024 frontend/scripts/accounts-browser.mjs + script `test:accounts:browser`: đăng ký, returnUrl, reload sau xóa localStorage, ghi chú + xung đột hai tab, nhắc +1 phút → chuông, lưu SVG → profile khác mở + so SHA-256, đăng xuất + back. Phụ thuộc: T021, T023.
- [X] T025 Chạy build + toàn bộ test + browser suite; ghi validation.md (PASS/FAIL/NOT RUN), README.md, frontend/README.md, CLAUDE.md phần Architecture. Phụ thuộc: T022–T024.
- [ ] T026 Kiểm tra thủ công (người dùng): bàn phím mọi trang mới, 360 px, 500 SVG, mất mạng giữa lưu, đóng web qua giờ hạn. Ghi validation.md. Phụ thuộc: T025.
