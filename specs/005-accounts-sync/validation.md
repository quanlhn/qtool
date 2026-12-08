# Validation: Tài khoản, ghi chú, nhắc nhở và đồng bộ bộ SVG

Ngày chạy: 08/12/2026. Máy: Windows 10 Pro, Node 22.17.1, npm 10.9.2, JDK 17 (JAVA_HOME), Chrome 158.0.8127.108 headless. CSDL trong test: PostgreSQL 18.7 nhúng (zonky); chưa chạy với PostgreSQL thật vì không có thông tin đăng nhập CSDL local.

## Lệnh và kết quả tự động

| Lệnh | Kết quả |
|---|---|
| `backend/: ./mvnw.cmd verify` | BUILD SUCCESS, 27 test, 0 lỗi: AuthApiTests 8, NoteApiTests 5, ReminderApiTests 6, SvgSyncApiTests 5, OwnershipApiTests 1, TextNormalizerTests 2. Flyway chạy V1 thật; Hibernate validate đạt. |
| `frontend/: npm run build` | Exit 0. Initial 1,10 MB (trước feature: 1,06 MB), không vượt ngưỡng cảnh báo 1,1 MB của budget. Trang mới là lazy chunk. Cảnh báo CommonJS css-tree và 14 selector `0%` có từ trước. |
| `frontend/: npm test -- --watch=false` | 38 file, 145 test đạt (126 cũ + 19 mới: api-client, auth, notes, reminders, notifications, svg-sync). |
| `npm run test:accounts:browser` (APP_URL :14210 = `serve:dist` có `API_ORIGIN=http://localhost:8080`; `NO_API_URL` :14211 = `serve:dist` không API; backend `spring-boot:test-run` với `--app.reminder.poll-ms=5000`) | 8/8 PASS, chi tiết bên dưới. Report `.cache/accounts-sync/report.json`. |
| `npm run test:browser`, `test:tools:browser`, `test:utilities:browser` (APP_URL :14210) | PASS với kỳ vọng mới 16 liên kết / 1 popup, popup Telegram, header search 16; chỉ cho phép request `/api/auth/me` trên trang công khai. |

Port 14200 đang bị một tiến trình cũ chiếm nên lượt này dùng PORT 14210/14211. Lệnh mặc định vẫn là 14200.

## Ánh xạ nghiệm thu

| AC / SC | Bằng chứng | Kết quả |
|---|---|---|
| US1/AC1–AC2, FR-01-A01–A03 | AuthApiTests: đăng ký trả cookie HttpOnly/SameSite=Lax, không có token trong body; trùng username khác hoa thường → 409 tại trường; mật khẩu 7 ký tự và 75 byte → 400; sai username và sai mật khẩu trả body giống hệt. Browser: lỗi trường có `aria-describedby`. | PASS |
| US1/AC3, FR-01-A04 | Browser: khách mở `/tools/notes` → `/login?returnUrl=%2Ftools%2Fnotes` → Đăng ký → quay lại `/tools/notes`. Unit: `safeReturnUrl` loại `//…`, `https://…`, `/\…`. | PASS |
| US1/AC4–AC5, FR-01-A05 | AuthApiTests: hạn 31/01/2027 → 28/02/2027 cùng giờ UTC; `/me` không đặt lại PT_SESSION; token sửa/hết hạn → 401; cookie hết hạn không chặn đăng nhập lại. Browser: xóa localStorage + reload vẫn đăng nhập. Unit: 401 từ API riêng → khách, nháp ghi chú vẫn giữ. | PASS |
| US1/AC6, FR-01-A06 | AuthApiTests: thiếu CSRF → 403 `CSRF_REJECTED`; logout trả cookie Max-Age=0. Browser: đăng xuất trên trang bộ tài khoản → về `/`, mất username; Back → `/login`; API trả 401. | PASS |
| US1/AC7, FR-01-A07 | Browser (NO_API_URL): `/tools/bmi` vẫn chạy, header hiện "Mất kết nối tài khoản" + Thử lại; `/tools/notes` chuyển tới Đăng nhập có lỗi + Thử lại. | PASS |
| US2/AC1–AC2, FR-03-G01–G03 | NoteApiTests: mới nhất lên đầu, tiêu đề trống/201 ký tự/nội dung 100.001 → 400, "HOP" khớp "Họp", "cho" khớp "CHỢ", `50%` khớp nguyên văn, giới hạn 2.000 → 422. Browser: tạo, tìm "HOP NHOM", trạng thái rỗng khi lọc. | PASS |
| US2/AC3, SC-003 | NoteApiTests: version cũ → 409 kèm `current`, ghi đè bằng version mới. Browser: tab 1 lưu qua API, tab 2 lưu → hiện bản máy chủ, ô nội dung giữ "Bản tab 2", Ghi đè → version 2. | PASS |
| US2/AC4–AC5, FR-03-G05/G06 | Unit: lỗi mạng và 401 giữ nháp, dirty vẫn true; xóa lỗi không xóa khỏi giao diện. Cảnh báo rời trang dùng `canLeave` + beforeunload. | PASS (unit); cảnh báo rời trang: thủ công |
| US2/AC6, US3/AC7, US4/AC8, SC-002 | OwnershipApiTests: B đọc/sửa/xóa ghi chú, đọc/sửa/hoàn tất/xóa nhắc, đánh dấu thông báo, đọc/ghi/commit/tải bộ và mục của A → 404; danh sách của B rỗng; dữ liệu A không đổi. | PASS |
| US3/AC1–AC2, FR-02-R01/R02 | ReminderApiTests: UTC + múi giờ gốc, sắp theo hạn, quá khứ/giờ không tồn tại (New York 10/03/2030 02:30)/ngày 30/02/múi giờ sai → lỗi tại trường; giờ lặp lấy offset sớm hơn. Browser: mặc định múi giờ thiết bị, lỗi "tương lai". | PASS |
| US3/AC3–AC5, SC-004 | ReminderApiTests với Clock giả: mở lại lúc 09:10 → đúng 1 thông báo sau 2 lần chạy job; hoàn tất/xóa trước hạn → 0; sửa hạn → chỉ hạn mới, nhắc đã đến hạn sửa hạn → thông báo thứ hai. | PASS |
| US3/AC6, FR-02-R07 | Browser: thông báo hiện trong chuông 25 s sau giờ hạn (job 5 s trong lượt này; cấu hình mặc định 15 s + poll 30 s ≈ tối đa 45 s, chưa đo trên cấu hình mặc định). Mở thông báo → `/tools/reminders/:id` có focus; đánh dấu đã đọc. NotificationApiTests: 52 thông báo → 50 mới nhất, unreadCount 52, đọc từng cái/tất cả. | PASS |
| US4/AC1, FR-06-S01 | Khách bấm Lưu vào tài khoản → `/login?returnUrl=/tools/svg-library` (mã); chưa có kịch bản browser riêng. | Thủ công |
| US4/AC2, AC4, FR-06-S02/S05 | Browser: 20 SVG → "Đã lưu 20 mục"; profile Chrome thứ hai đăng nhập, mở bộ: 20 mục, 20 hình xem trước sau kiểm tra an toàn, lọc 11/20, SHA-256 của nội dung tải về khớp từng tệp gốc. | PASS (20 mục; 500 mục chưa chạy) |
| US4/AC3, FR-06-S04 | SvgSyncApiTests: PUT lặp cùng sha → 200 không đổi. Unit: mất mạng giữa chừng không commit; thử lại bỏ qua mục đã có đúng sha. | PASS (API + unit); ngắt mạng thật: thủ công |
| US4/AC5, FR-06-S03 | SvgSyncApiTests: commit bỏ mục không liệt kê, đổi tên; commit thiếu mục → 409 không đổi bộ. Unit: lưu lần 2 commit đúng tập mới cùng ID bộ. | PASS |
| US4/AC6, FR-06-S06 | Browser: sau đăng xuất không còn tên mục trên trang; profile 2 chỉ có thư viện cục bộ rỗng trong IndexedDB; localStorage chỉ có khóa `pt-svg-link:`. API trả `Cache-Control: no-store`. | PASS |
| US4/AC7, FR-06-S07 | SvgSyncApiTests: 2.000 mục hoặc 50 MiB → 422, mục > 1 MiB → 422 nêu tên tệp, sha sai/không phải SVG → 400. Unit: quota liệt kê mục chưa lưu, không báo thành công. | PASS |
| FR-01-A09 | Unit catalog 16/1; browser 3 suite cũ đếm 16 liên kết, 1 popup. | PASS |
| FR-COM-09 | OwnershipApiTests: log của kịch bản không chứa nội dung sentinel, mật khẩu hay JWT. Handler lỗi chung chỉ log tên lớp exception. | PASS (log test) |
| FR-COM-10 | Browser: `/tools/notes`, `/tools/notes/:id`, `/tools/reminders`, bộ tài khoản không tràn ngang ở 360 px. | PASS (tự động); bàn phím: thủ công |
| FR-COM-11 | `docs/openapi.yaml` có 22 operation khớp controller. Chưa chạy công cụ lint OpenAPI. | Chưa kiểm bằng công cụ |

## Chưa chạy / thủ công (T026, người dùng)

- Bàn phím trên mọi trang mới: Tab qua form Đăng nhập/Đăng ký, ghi chú (Lưu, Xóa, hai nút xung đột), nhắc nhở (Sửa/Hoàn tất/Xóa, chọn múi giờ), chuông thông báo (mở, Tab trong panel, Esc trả focus), Lưu vào tài khoản, Tải xuống trên trang bộ tài khoản. Focus nhìn thấy được.
- Trạng thái rỗng/đang tải/lỗi: danh sách ghi chú rỗng, nhắc nhở rỗng, bộ tài khoản rỗng; tắt backend khi đang ở trang ghi chú rồi bấm Lưu (phải giữ nháp, có Thử lại); hết phiên khi đang soạn.
- Cảnh báo rời ghi chú có thay đổi chưa lưu: chuyển trang, đổi ghi chú, tải lại.
- SC-005: lưu bộ 500 SVG (có hai tệp trùng tên), ngắt mạng giữa chừng rồi Thử lại, mở ở profile khác và tìm hai mục trùng tên.
- SC-004/US3-AC3: đóng web trước giờ hạn, mở lại sau giờ hạn, với cấu hình mặc định (job 15 s).
- Chạy với PostgreSQL thật qua profile `postgres` và đặt `JWT_SECRET`.
- `ng serve` (dev proxy) với backend: chưa chạy; e2e dùng bản production qua `serve:dist`.
