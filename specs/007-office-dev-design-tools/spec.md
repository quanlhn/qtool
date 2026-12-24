# Feature Specification: Công cụ hằng ngày cho lập trình, thiết kế, văn phòng

**Feature Directory**: `specs/007-office-dev-design-tools`
**Created**: 2026-12-24
**Status**: Đã triển khai, chờ chủ dự án xem lại
**Input**: "Nghĩ thêm nhiều tool khác mà các developer, designer, nhân viên văn phòng hay dùng và cập nhật vào personal-toolbox"

Nguồn nghiệp vụ và ví dụ nghiệm thu đầy đủ nằm ở [SRS](../../docs/SRS-Personal-Toolbox.md) FR-01-N08/N09 và FR-18–FR-29. File này ghi phạm vi và quyết định, không chép lại SRS.

## Phạm vi

| FR | Công cụ | Route | Nhóm |
|---|---|---|---|
| FR-18 | JSON | `/tools/json-formatter` | Lập trình |
| FR-19 | Giải mã JWT | `/tools/jwt-decoder` | Lập trình |
| FR-20 | Mã hóa văn bản | `/tools/text-encoder` | Lập trình |
| FR-21 | So sánh văn bản | `/tools/text-diff` | Lập trình |
| FR-22 | Giải thích cron | `/tools/cron-explainer` | Lập trình |
| FR-23 | Màu sắc | `/tools/color-tools` | Thiết kế |
| FR-24 | Gradient và bóng đổ | `/tools/css-gradient-shadow` | Thiết kế |
| FR-25 | Nén và đổi cỡ ảnh | `/tools/image-compressor` | Thiết kế |
| FR-26 | Xử lý văn bản | `/tools/text-cleaner` | Văn phòng |
| FR-27 | Đọc số tiền thành chữ | `/tools/money-to-words` | Văn phòng |
| FR-28 | CSV và JSON | `/tools/csv-json` | Văn phòng |
| FR-29 | Ngày làm việc | `/tools/working-days` | Văn phòng |

## Yêu cầu chung

- Mọi công cụ công khai, chạy trong trình duyệt, không gọi API; nội dung nhập không vào URL, console hay telemetry.
- Nội dung nhập chỉ hiển thị dạng văn bản, không dựng thành HTML.
- Không thêm thư viện. Trang tải lười, không làm tăng đáng kể phần tải ban đầu.

## Quyết định (tự chọn khi chủ dự án vắng, có thể đổi)

- Thêm nhóm **Văn phòng**. Sidebar gập được từng nhóm (N08), trên điện thoại bắt đầu ở dạng thu gọn (N09).
- JWT chỉ giải mã, trang nói rõ chữ ký chưa được kiểm tra.
- Cron theo cú pháp 5 trường của Linux; không nhận trường giây hay ký hiệu riêng của Quartz.
- UUID tạo được cả khi mở bằng HTTP; mã băm cần HTTPS hoặc localhost vì WebCrypto yêu cầu.
- Nén ảnh dùng canvas của trình duyệt: PNG chỉ nhỏ đi khi giảm kích thước; EXIF bị bỏ; tải nhiều ảnh bằng tệp ZIP không nén tự viết.
- Số tiền: mặc định linh/nghìn/tư, đổi được sang lẻ/ngàn/bốn; chỉ đọc số nguyên.
- CSV → JSON giữ mọi ô dạng chuỗi trừ khi bật đổi kiểu; JSON → CSV mặc định chặn công thức Excel.
- Ngày làm việc không kèm lịch nghỉ chính thức. Danh sách lễ chỉ lưu trên thiết bị khi người dùng chọn Nhớ.

## Ngoài phạm vi

- **Mã QR: không làm.** Điều kiện là bộ mã hóa phải được kiểm chứng bằng cách giải mã. Chrome trên máy này không có `BarcodeDetector`, trong dự án và Python cũng không có thư viện giải mã nào, nên không kiểm chứng độc lập được.
- Đọc phần lẻ của số tiền, nghỉ nửa ngày, ảnh động, kiểm tra chữ ký JWT.
