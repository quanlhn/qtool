# Research: Tài khoản, ghi chú, nhắc nhở và đồng bộ bộ SVG

Mỗi mục: Quyết định / Lý do / Phương án đã loại. Quy tắc nghiệp vụ xem [spec.md](spec.md).

## R1 — JWT trong cookie (FR-01-A02/A05)

- **Quyết định**: `spring-boot-starter-oauth2-resource-server` (Spring Security 6.5, Nimbus JOSE). Phát hành bằng `NimbusJwtEncoder` HS256 với khóa ≥ 256 bit lấy từ `JWT_SECRET`; nếu thiếu thì sinh khóa ngẫu nhiên lúc khởi động và ghi cảnh báo (phiên mất khi khởi động lại). Giải mã bằng `NimbusJwtDecoder.withSecretKey(...).macAlgorithm(HS256)`: kiểm chữ ký, chỉ chấp nhận HS256, kiểm `exp`. `BearerTokenResolver` tùy biến đọc cookie `PT_SESSION`, bỏ qua header Authorization.
- **Hạn**: `ZonedDateTime.now(UTC).plusMonths(1)` một lần lúc phát hành, dùng cho `exp`, `Max-Age` của cookie và `expiresAt` (31/01 → 28 hoặc 29/02 cùng giờ). `/me` không phát hành lại.
- **Cookie**: `HttpOnly`, `Path=/`, `SameSite=Lax`, `Secure` theo `COOKIE_SECURE` (bật khi chạy HTTPS).
- **Lý do**: Dùng bộ kiểm tra JWT sẵn có, đã xử lý thuật toán và hạn. Không thêm thư viện JWT riêng.
- **Đã loại**: jjwt (thêm phụ thuộc, tự ghép filter); session HTTP phía máy chủ (CODING-PRINCIPLES chọn JWT); lưu token ở localStorage (lộ cho script).

## R2 — CSRF cho SPA (FR-01-A06)

- **Quyết định**: `CookieCsrfTokenRepository.withHttpOnlyFalse()` (cookie `XSRF-TOKEN`, header `X-XSRF-TOKEN`), handler cho SPA (token thô trong header, không mã hóa BREACH) và một filter buộc nạp token ở mọi request để cookie luôn có sẵn. Angular `HttpClient` tự gửi header cho request đổi dữ liệu cùng origin. Mọi POST/PUT/DELETE, kể cả đăng ký/đăng nhập/đăng xuất, cần CSRF. Phiên stateless.
- **Lý do**: Cookie JWT và token CSRF tách biệt như CODING-PRINCIPLES §2; khớp mặc định của Angular, không cần code gửi header thủ công.
- **Đã loại**: tắt CSRF dựa vào SameSite (SameSite=Lax không chặn mọi tình huống, trái nguyên tắc).

## R3 — Băm mật khẩu và đầu vào tài khoản (FR-01-A01/A03)

- **Quyết định**: `BCryptPasswordEncoder` (giới hạn 72 byte khớp FR-01-A01; kiểm tra byte UTF-8 trước khi băm). Username chuẩn hóa `trim().toLowerCase(Locale.ROOT)`, regex `^[a-z0-9._-]{3,32}$`, cột UNIQUE. Đăng nhập sai luôn chạy so khớp băm với một băm giả khi username không tồn tại để thời gian phản hồi tương đương, trả cùng mã lỗi.
- **Đã loại**: Argon2 (cần Bouncy Castle, thêm phụ thuộc); cho phép mật khẩu > 72 byte rồi cắt ngầm.

## R4 — Xung đột phiên bản ghi chú (FR-03-G04)

- **Quyết định**: Cột `version` (JPA `@Version`). PUT gửi `version` client đang có; khác bản máy chủ thì trả 409 kèm bản hiện tại. Ghi đè có chủ ý là PUT lại với `version` của bản máy chủ vừa nhận. Race giữa hai request đồng thời được JPA chặn (`OptimisticLockException` → 409).
- **Đã loại**: last-write-wins (trái nghiệm thu); khóa bi quan (giữ khóa qua thao tác người dùng).

## R5 — Tìm ghi chú không dấu (FR-03-G03)

- **Quyết định**: Cột `search_text` = tiêu đề + nội dung đã chuẩn hóa ở Java (NFD, bỏ dấu kết hợp, `đ→d`, chữ thường). Truy vấn `owner_id = ? AND search_text LIKE ? ESCAPE '\'` với từ khóa cũng được chuẩn hóa và thoát `% _ \`. Frontend dùng cùng quy tắc chuẩn hóa với catalog (`normalizeCatalogText`).
- **Lý do**: Không cần extension `unaccent` (cần quyền superuser), hành vi giống nhau giữa máy dev, test và triển khai. ≤ 2.000 ghi chú mỗi tài khoản nên lọc theo owner rồi LIKE là đủ.
- **Đã loại**: full-text search PostgreSQL (không hỗ trợ tìm một phần từ, cấu hình tiếng Việt); lọc ở client (phải tải toàn bộ nội dung).

## R6 — Lịch nhắc và thông báo không trùng (FR-02-R03–R06)

- **Quyết định**: `@Scheduled(fixedDelay = 15 s)` chạy trong một transaction: `INSERT INTO notification … SELECT … FROM reminder WHERE status='PENDING' AND due_at <= :now ON CONFLICT (reminder_id, schedule_version) DO NOTHING`, rồi `UPDATE reminder SET status='DUE' …` với cùng điều kiện. Ràng buộc UNIQUE `(reminder_id, schedule_version)` bảo đảm duy nhất kể cả khi job chạy lại, hai instance chạy song song hoặc máy chủ khởi động lại. `Clock` được inject để test đặt giờ.
- **Sửa hạn**: tăng `schedule_version`, đặt `status='PENDING'`; thông báo cũ (nếu có) giữ lại, lịch cũ không còn được chọn. Hoàn tất: `status='COMPLETED'`. Xóa: cascade xóa thông báo.
- **Múi giờ**: chỉ nhận ID vùng trong `ZoneId.getAvailableZoneIds()`; `ZoneRules.getValidOffsets(local)` rỗng (giờ rơi vào khoảng nhảy DST) thì từ chối; giờ lặp lấy offset sớm hơn (`ZonedDateTime.ofLocal` mặc định).
- **Đã loại**: một timer cho mỗi nhắc trong bộ nhớ (mất khi khởi động lại); Quartz (nặng cho một truy vấn định kỳ).

## R7 — Hộp thông báo trong web (FR-02-R07)

- **Quyết định**: Khi đã đăng nhập, layout hỏi `GET /api/notifications` lúc khởi động, mỗi 30 giây khi tab hiển thị và ngay khi `visibilitychange` về hiển thị. Phản hồi gồm `unreadCount` và 50 thông báo mới nhất. 30 s + job 15 s cho độ trễ tối đa ≈ 45 s < 60 s.
- **Đã loại**: SSE/WebSocket (thêm hạ tầng, cookie qua kết nối dài); FCM (đợt sau).

## R8 — Đồng bộ SVG lặp an toàn (FR-06-S02–S04, S07)

- **Quyết định**: ID bộ và ID mục do client tạo (UUID; ID mục trùng ID cục bộ). Luồng: `PUT /svg-collections/{id}` (tạo/đổi tên) → `GET …/items` (ID, sha256, đã xác nhận hay chưa) → với từng mục cục bộ chưa có đúng sha256: `PUT …/items/{itemId}` (JSON gồm tên, kích thước, sha256, nội dung base64; máy chủ kiểm sha256, cỡ ≤ 1 MiB, hạn mức) → `POST …/commit` với danh sách ID. Commit khóa dòng bộ (`SELECT … FOR UPDATE`), kiểm mọi ID đã tải đủ, đánh dấu xác nhận, xóa mục không còn trong danh sách, đổi tên bộ. Mục mới tải nhưng chưa commit ở trạng thái chờ, không hiện cho người xem.
- **Base64**: bảo toàn đúng byte gốc (kể cả SVG UTF-16 có BOM) qua JSON; 1 MiB → ~1,4 MB request, chấp nhận được.
- **Phục vụ nội dung**: `GET …/items/{itemId}/content` trả `application/octet-stream`, `Content-Disposition: attachment`, `X-Content-Type-Options: nosniff`, `Cache-Control: no-store`, nên trình duyệt không thực thi SVG từ máy chủ. Frontend xem trước qua `SvgSafetyService` + raster PNG hiện có.
- **Kiểm tra phía máy chủ**: cỡ, sha256, hạn mức và nội dung bắt đầu bằng XML/`<svg` sau BOM/khoảng trắng; không chạy lại bộ kiểm tra an toàn đầy đủ của frontend (bên đọc luôn kiểm lại trước khi hiển thị).
- **Đã loại**: tải nguyên bộ trong một request (500 × 10 KB vẫn ổn nhưng không tiếp tục được khi mất mạng); multipart (OpenAPI/test phức tạp hơn mà không lợi gì ở cỡ này).

## R9 — Không để lộ dữ liệu sau đăng xuất (FR-01-A06, FR-06-S06)

- **Quyết định**: API riêng trả `Cache-Control: no-store`. Dữ liệu riêng chỉ nằm trong signal của management có phạm vi trang hoặc layout. `AuthManagement` phát trạng thái người dùng; khi về khách, hộp thông báo xóa danh sách, trang riêng chuyển về Đăng nhập (route bị hủy nên state bị hủy). Liên kết bộ cục bộ ↔ bộ tài khoản lưu trong localStorage theo khóa `pt-svg-link:<userId>`, chỉ chứa ID, không phải nội dung.
- **Đã loại**: cache dữ liệu riêng trong IndexedDB để mở nhanh (trái FR-06-S06).

## R10 — Kiểm thử với PostgreSQL thật không cần Docker

- **Quyết định**: Test dùng `io.zonky.test:embedded-database-spring-test` 2.8.0 + binaries PostgreSQL 18.7 (BOM `embedded-postgres-binaries-bom`), scope test; Flyway chạy migration thật. Một lớp `TestToolboxApplication` trong `src/test` chạy app với PostgreSQL nhúng qua `spring-boot:test-run` để kiểm thử trình duyệt end-to-end. Máy này có PostgreSQL 18 nhưng không có thông tin đăng nhập, Docker không chạy.
- **Đã loại**: Testcontainers (cần Docker); H2 chế độ PostgreSQL (khác `ON CONFLICT`, `FOR UPDATE`, kiểu thời gian).

## R11 — Frontend theo CODING-PRINCIPLES §7

- **Quyết định**: `core/api/api-client.service.ts` là service-core (`get/post/put/delete/getBlob`, chuẩn hóa lỗi thành `ApiError {kind: network|unauthorized|not-found|conflict|validation|quota|server, code, message, fieldErrors, body}`). Mỗi tính năng có `*.service.ts` (gọi API, trả response), `*.management.ts` (signal, đổi response → model), component (controller). Interceptor 401 báo `AuthManagement` về khách nhưng không tự rời trang đang soạn (US1/AC5).
- **Route**: `/login`, `/register` (không thuộc catalog), `/tools/notes`, `/tools/notes/:id`, `/tools/reminders`, `/tools/svg-library/account/:collectionId`. Guard `authGuard` chờ `AuthManagement.ready()`.
- **Máy chủ tĩnh**: `serve-dist.mjs` thêm `API_ORIGIN` để proxy `/api` khi chạy e2e; khi không đặt thì trả 503 JSON cho `/api/*` để trang công khai vẫn chạy và hiển thị lỗi kết nối đúng FR-01-A07.
