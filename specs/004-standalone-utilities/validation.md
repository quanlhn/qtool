# Validation — Feature 004, FR-04, FR-05, FR-12–FR-16

Ngày: 08/12/2026. Mã đã triển khai: 7 trang lazy (`/tools/stopwatch-alarm`, `/tools/bmi`, `/tools/epoch`, `/tools/image-base64`, `/tools/address-generator`, `/tools/calculator`, `/tools/date-calculator`), engine thuần có unit test, drop zone dùng chung `shared/file-drop-zone.component.ts` (svg-import-zone bọc lại, giữ API). Catalog: 14 ready, 3 unavailable (FR-02, FR-03, FR-17).

**Kết luận**: các suite tự động PASS. Chưa chứng nhận toàn bộ gate vì T029 (kiểm tra bằng tay) chưa chạy. Checklist requirements không có mục chưa tick. Không có `.specify/extensions.yml`, nên không có hook trước/sau implement. Không đổi backend/API/OpenAPI, không thêm package.

Môi trường: Windows 10.0.19045, Node 22.17.1, npm 10.9.2, Chrome 158.0.8127.108 headless (profile tạm riêng). Dùng `node_modules` hiện có, không chạy `npm ci` trong lượt này.

## Baseline (T001, trước khi sửa mã)

| Lệnh | Kết quả |
|---|---|
| `npm run build` | Exit 0 |
| `npm test -- --watch=false` | Exit 0: 86 test / 22 file |

## Lệnh cuối

| Lệnh (từ `frontend/`) | Kết quả |
|---|---|
| `npm test -- --watch=false` | Exit 0: **126 test / 32 file**, không skip. Mới: stopwatch 3, alarm-schedule 3, management 4, calculator 6, epoch 4, civil-date 4, BMI 4, address 5, image 5, file-drop-zone 1, catalog FR-COM-07 1. |
| `npm run build` | Exit 0, initial 1,06 MB (dưới mức cảnh báo 1,1 MB). Mỗi công cụ một lazy chunk (2,9–10 kB). Cảnh báo CommonJS css-tree và 14 selector `0%` có từ trước. |
| `ng build --configuration=browser-test` | Exit 0. |
| `npm run test:utilities:browser` (production :14200) | Exit 0, 9 nhóm PASS, xem bảng dưới. Báo cáo `.cache/standalone-utilities/utilities-browser.json`. |
| `npm run test:tools:browser` (production :14200) | Exit 0, 8 nhóm PASS với kỳ vọng mới 14 liên kết/3 popup/header search 14. |
| `APP_URL=http://127.0.0.1:14201 npm run test:tools:browser` | Exit 0, 8 nhóm PASS trên browser-test. |
| `APP_URL=http://127.0.0.1:14200 npm run test:browser` | Exit 0 (smoke FR-01). |
| `npm run test:svg:browser` (browser-test :14201, sau `fixtures:svg`) | Exit 0, 12 nhóm PASS, gồm chọn bằng picker và drop qua drop zone dùng chung (hồi quy T017). |
| Quét `eval(` / `Function(` trong 7 thư mục feature mới | Không có (FR-15-K05). |
| `git diff --check` | Exit 0. |

## Browser suite `utilities-browser.mjs`

| Nhóm | Phạm vi |
|---|---|
| FR-COM-07/SC-008 | 14 liên kết + 3 popup; mở 7 route bằng Tab/Enter khi sidebar mở rộng và thu gọn, `aria-current`; popup FR-17 bằng Space không đổi URL; reload; 360px không tràn ngang; header search ra 14. |
| US1/AC1, AC2, AC7 | Bắt đầu/Tạm dừng/Tiếp tục/Đặt lại; thời gian tạm dừng đứng yên; rời sang BMI có hộp thoại, chọn Ở lại thì giữ trang; popup FR-17 không dừng đồng hồ; reload hiện `beforeunload` và hủy được. |
| US1/AC3, AC4, AC6, SC-001 | Xem trước ngày giờ reo; reo 51 ms sau giờ đặt (≤ 1 s) và Dừng chuông; Tắt trước giờ thì không reo; trễ > 60 s thì "Đã bỏ lỡ báo thức HH:MM". Dùng `Date.now()` giả lập dịch giờ, không phải chờ thật hay máy ngủ thật. |
| US1/AC5 | `AudioContext` bị thay bằng bản luôn `suspended`: hiện thông báo âm thanh bị chặn, vẫn có tín hiệu reo bằng chữ. Đây là giả lập, không phải autoplay policy thật. |
| US2/SC-002 | 4 biểu thức SRS cho cùng kết quả bằng phím thật (CDP key events) và bằng nút; `5/0` và `(2+3` cho hai thông báo khác nhau, biểu thức còn nguyên; Backspace/Escape. |
| US3/US4/US7 | Epoch ISO và lỗi trường; khoảng cách 2 ngày, 31/04/2026 xóa kết quả; BMI 22,5, chiều cao 0 báo lỗi và xóa kết quả. |
| US5/SC-005 | PNG/JPEG/WebP do canvas tạo; SHA-256 phần dữ liệu Data URL khớp tệp gốc; hai nút sao chép đúng chuỗi (click chuột thật); GIF đổi tên `.png` và thả 2 tệp bị từ chối mà vẫn giữ kết quả; 360px. |
| US6/SC-006 | 100 MAC (LAA, unicast) và 100 IPv6 rút gọn chuẩn trong `2001:db8::/32`, không trùng; sao chép toàn bộ; số lượng 0/2.5/101 giữ lô cũ. |
| FR-COM-04/SC-008 | Không có runtime exception, không có request khác origin hay `/api/`, không có giá trị sentinel trong URL request http(s)/ws hay console. URL `data:` của ảnh xem trước được loại khỏi kiểm tra vì trình duyệt đọc tại chỗ, không gửi qua mạng. |

## Lỗi phát hiện và sửa trong lượt này

- Trên 360px khi sidebar mở rộng, `nbInput` của epoch/tính ngày/BMI/sinh địa chỉ tràn ngang vì Nebular giới hạn qua biến `--input-medium-max-width` (20rem). Đã sửa trong style của 4 trang. Thử sửa toàn cục trong `styles.scss` rồi bỏ, vì nó làm ô tìm header và ô regex trên desktop rộng ra (đo 320→354 px và 320→992 px).
- Máy tính: Escape chỉ xóa signal, DOM được xóa ở lần render sau, nên phím gõ ngay sau Escape bị nối vào biểu thức cũ. Đã sửa bằng cách xóa giá trị ô nhập ngay trong handler.
- Harness: đọc kết quả trước khi render (đổi sang chờ giá trị kỳ vọng); `click()` qua JS không có user activation nên clipboard/`beforeunload` không chạy (đổi sang chuột/phím CDP); Windows clipboard trả CRLF (chuẩn hóa khi so). Không bỏ assertion nào.
- Hai kỳ vọng tính tay trong epoch.spec sai (giá trị 13 chữ số chỉ là ms). Đã sửa test cho đúng ý đồ biên; engine không đổi.

## Chưa chạy (T029, NOT RUN)

- Tab qua từng trang bằng bàn phím thật và kiểm tra focus nhìn thấy; 360px trên thiết bị/khung thật.
- Tab nền 30 giây (US1/AC2) với timer bị trình duyệt giảm tần suất.
- Máy ngủ thật qua giờ reo, 3 lần (US1/AC6, SC-001).
- Autoplay policy thật chặn âm thanh (US1/AC5), nghe âm báo thật.
- Kéo thả ảnh bằng chuột thật; clipboard bị chặn (FR-COM-05) trên trang ảnh/địa chỉ.
- Tên múi giờ hiển thị ở epoch trên máy có múi giờ khác.
