# Implementation Plan: Công cụ hằng ngày cho lập trình, thiết kế, văn phòng

**Date**: 24/12/2026 | **Spec**: [spec.md](spec.md) | **Tasks**: [tasks.md](tasks.md) | **Kết quả**: [validation.md](validation.md)

Tệp này được viết sau khi làm xong, để ghi lại cách làm đã chọn.

## Phạm vi

Chỉ frontend: 12 trang mới FR-18–FR-29. Không đổi backend, `docs/openapi.yaml` hay CSDL. Không thêm và không nâng thư viện.

## Cách làm

- Mỗi công cụ một thư mục `features/<id>/`: trang → `*.management.ts` (signals) → hàm thuần trong `services/`. Test từ ví dụ nghiệm thu gọi thẳng hai lớp sau, không cần DOM.
- Danh mục `tool-catalog.ts` là nguồn duy nhất cho trang chủ, tìm kiếm và sidebar; mỗi trang là một route tải lười nên phần tải đầu gần như không tăng.
- Phần dùng chung nằm ở `shared/`: ô kết quả có sao chép, bộ đọc JSON, Base64, nhận dạng và kích thước ảnh, tải tệp, module chọn ngày kiểu Việt Nam.
- Nội dung người dùng chỉ được gắn dạng văn bản, không vào URL, API hay log. localStorage chỉ giữ danh sách ngày nghỉ (FR-29, trên máy này) và nhóm menu đang gập.

## Quyết định chính

| Việc | Chọn | Lý do |
|---|---|---|
| Đọc JSON | Bộ đọc riêng | Giữ nguyên chữ số lớn, báo đúng dòng/cột, báo khóa lặp |
| So sánh văn bản | Myers O(ND), bỏ trước các dòng chỉ có ở một bên | Kết quả ngắn nhất, có giới hạn số bước nên không treo |
| Kết quả dài | Ô chỉ hiển thị phần đầu | Gần hết thời gian chờ là do trình duyệt dựng ô văn bản lớn |
| Dấu ngăn cách khi ghi CSV | Chấm phẩy | Hợp với Excel cài tiếng Việt; đổi được ngay trên trang |
| Mã QR | Không làm | Không có bộ giải mã độc lập để kiểm chứng |

## Kiểm tra theo hiến chương

Có FR và ví dụ nghiệm thu trước khi viết test; dùng được bằng bàn phím; không tràn ngang ở 360 px; dữ liệu ở lại trình duyệt; build trong ngưỡng 1,1 MB. Kết quả thật ở validation.md.
