# Tasks: Công cụ hằng ngày cho lập trình, thiết kế, văn phòng

Input: [spec.md](spec.md), [SRS](../../docs/SRS-Personal-Toolbox.md) FR-18–FR-29. Mỗi task công cụ gồm: mục SRS, danh mục, route, trang, test từ ví dụ nghiệm thu, xem trang ở 1366 và 360 px.

- [X] T001 Nhóm Văn phòng trong `core/catalog/tool-catalog.ts`, màu nhóm ở trang chủ; sidebar gập nhóm và thu gọn trên điện thoại (`layout/navigation-groups.management.ts`, FR-01-N08/N09).
- [X] T002 FR-18 `features/json-formatter`, bộ đọc JSON dùng chung `shared/json`.
- [X] T003 FR-19 `features/jwt-decoder`; `shared/encoding/base64.ts`.
- [X] T004 FR-20 `features/text-encoder`.
- [X] T005 FR-21 `features/text-diff`.
- [X] T006 FR-22 `features/cron-explainer`.
- [X] T007 FR-23 `features/color-tools`.
- [X] T008 FR-24 `features/css-gradient-shadow`.
- [X] T009 FR-25 `features/image-compressor`; chuyển `sniffImage` sang `shared/image-sniff.ts`, thêm `shared/read-bytes.ts`, `shared/download.ts`.
- [X] T010 FR-26 `features/text-cleaner`.
- [X] T011 FR-27 `features/money-to-words`.
- [X] T012 FR-28 `features/csv-json`.
- [X] T013 FR-29 `features/working-days`.
- [X] T014 Sửa lỗi có từ trước phát hiện khi làm T013: `NbDatepickerModule` cấp lại date service gốc nên trang Tính ngày (FR-16) không hiển thị. Thêm `shared/dmy-datepicker.module.ts`, dùng ở date-calculator, reminders, working-days.
- [X] T015 Cập nhật số mục/nhóm trong AGENTS.md, CLAUDE.md, README.md, frontend/README.md, CODING-PRINCIPLES, SRS, test danh mục và ba script trình duyệt cũ; thêm `scripts/office-tools-browser.mjs`.
- [X] T016 Chạy toàn bộ unit test, build production, script trình duyệt; ghi [validation.md](validation.md).
- [ ] T017 Chủ dự án kiểm tra bằng tay các mục ở cuối validation.md.
- Không làm: mã QR, xem lý do trong spec.md.

## Sửa sau đánh giá độc lập

- [X] T018 M1: ô kết quả dài chỉ hiển thị phần đầu, sao chép và tải về lấy đủ (`shared/copy-code.component.ts`).
- [X] T019 M2: thuật toán Myers cho FR-21, test dựng lại hai văn bản trên đầu vào ngẫu nhiên.
- [X] T020 M3: "Đến nội dung chính" đưa focus vào nội dung, không đổi URL.
- [X] T021 M4: sửa Nhắc nhở nhận đúng tháng, giờ khi chọn lại ngày; chữ tiếng Việt; Escape đóng. Phần tràn ở 360 px còn mở, xem validation.md.
- [X] T022 L1–L4: phần lẻ toàn số 0, viết hoa đầu câu chạy một lượt, dấu chấm phẩy mặc định khi ghi CSV, đọc kích thước ảnh trước khi giải mã.
- [X] T023 L5: [plan.md](plan.md).
- [X] T024 Menu điện thoại: nút Mở rộng, chữ Menu; đặt menu ngay dưới header (trước đó 76 px đầu bị header che).
- [X] T025 Sửa selector cũ của các bộ kiểm tra trình duyệt; sửa tràn 360 px ở Bấm giờ và Thư viện SVG.

## Ứng viên sau này (chưa làm, chưa có FR)

- Chuyển đổi múi giờ.
- Nhập dữ liệu dạng HEX trong Mã hóa văn bản.
- Tìm và thay thế trong Xử lý văn bản.
- Mã QR, khi có bộ giải mã độc lập để kiểm chứng.
