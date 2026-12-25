# Validation

Chạy ngày 25/12/2026 trên mã cuối. Windows 10 Pro, Chrome headless cài sẵn.

| Lệnh (trong `frontend/`) | Kết quả |
|---|---|
| unit test đầy đủ | 73 file, 349 test đạt, 0 lỗi |
| build production | Đạt, initial 997 kB (ngưỡng cảnh báo 1,1 MB). Cảnh báo css-tree và selector có từ trước |
| `browser-smoke`, `tools-browser`, `office-tools-browser`, `utilities-browser` | PASS |
| `svg-library-browser` (bản `browser-test`) | PASS |

`office-tools-browser` có bước cho Mã QR (VietQR) và Lịch âm dương. Trang cần đăng nhập được xem với API giả.

## Mã QR

- jsQR đọc lại đúng nội dung của cả năm loại, có tiếng Việt, emoji và văn bản 1.000 byte. PNG do trang xuất ra (1.007 px) cũng đọc lại đúng trong Chrome.
- Hai chuỗi VietQR trùng từng ký tự với ví dụ của thư viện khác; CRC đúng với giá trị kiểm chuẩn và ba chuỗi có sẵn.

## Lịch âm dương

- 21 mốc Tết từ 1968 đến 2033, trong đó có các năm Việt Nam khác Trung Quốc (1968, 1969, 1985, 2007, 2030); 17 năm nhuận và 6 năm không nhuận.
- Mọi ngày từ 1968 đến 2100 đổi sang âm rồi đổi lại đúng ngày cũ.
- So thô với lịch Trung Quốc của trình duyệt, 1990–2060: lệch không quá một ngày. Lịch đó tự sai một ngày ở vài năm (cho Tết 2027 là 07/02, lịch đã công bố là 06/02), nên không dùng làm chuẩn.

## Chưa kiểm tra

- Quét VietQR bằng app ngân hàng thật, quét Wi-Fi và danh thiếp bằng điện thoại.
- `accounts-browser` đã sửa selector nhưng chưa chạy vì cần backend.
- Trình đọc màn hình, Firefox, Safari.
- TB-20 mới sửa một phần: khung xem Mẫu HTML/CSS thấp hơn nhưng không tự theo chiều cao nội dung, vì khung được cách ly.
