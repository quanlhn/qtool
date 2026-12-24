# Validation: Công cụ hằng ngày cho lập trình, thiết kế, văn phòng

Ngày chạy: 24/12/2026. Máy: Windows 10 Pro, Node 22.17.1, Chrome headless cài sẵn. Kết quả dưới đây là của mã sau đợt sửa theo đánh giá độc lập.

## Lệnh và kết quả

| Lệnh (trong `frontend/`) | Kết quả |
|---|---|
| `npm test -- --watch=false` | 66 file, 317 test đạt, 0 lỗi (trước đợt sửa: 64 file, 305 test; trước khi thêm công cụ: 41 file, 157 test) |
| `npm run build` | Exit 0. Initial 1,02 MB (ngưỡng cảnh báo 1,1 MB). Cảnh báo css-tree và 14 selector có từ trước |
| `test:browser` | PASS |
| `test:tools:browser` | PASS, 8 nhóm kiểm tra |
| `test:utilities:browser` | PASS, 9 nhóm |
| `test:office-tools:browser` | PASS, 17 nhóm |
| `test:svg:browser` (bản `browser-test`) | PASS, 12 nhóm |
| `test:accounts:browser` | PASS, 9 nhóm; backend là bản sao chạy `spring-boot:test-run` với PostgreSQL nhúng ở cổng 8092, không cấu hình Telegram/FCM |

Sau lượt chạy cả sáu script chỉ còn đổi quy tắc phần lẻ `,00` của FR-27; unit test, build, `test:browser`, `test:tools:browser` và `test:office-tools:browser` đã chạy lại trên mã cuối, ba script kia thì không.

## Các script trình duyệt cũ

Bản trước của tệp này ghi `test:browser` "không ổn định". **Ghi như vậy là sai.** Script đúng, ứng dụng có lỗi: liên kết "Đến nội dung chính" mở trang chủ vì `<base href="/">`. Lỗi có từ trước, nay đã sửa.

| Script | Nguyên nhân FAIL | Đã làm |
|---|---|---|
| `test:browser` | Lỗi ứng dụng ở liên kết "Đến nội dung chính" | Sửa ứng dụng; script kiểm tra thêm URL không đổi |
| `test:tools:browser` | Selector cũ bấm nhầm nút sao chép | Sửa selector |
| `test:utilities:browser` | Khoảng trắng quanh chữ; trang Bấm giờ rộng 381 px ở màn 360 px | Thêm `trim()`; sửa trang |
| `test:accounts:browser` | Ghi chú nay mở hộp thoại; liên kết đầu tiên trong hộp thông báo nay là Cài đặt; máy thứ hai kiểm IndexedDB trước khi trang mở xong | Kiểm cả hộp thoại lẫn trang riêng; sửa selector; chờ trang mở xong. Thêm kiểm tra bộ chọn ngày |
| `test:svg:browser` | Khoảng trắng quanh tên; trang Thư viện SVG tràn ở 360 px; script cấm mọi `/api/` trong khi khung trang có hỏi phiên đăng nhập | Thêm `trim()`; sửa trang; chỉ cho qua đúng `/api/auth/me` như hai script khác |

## Kết quả dài (M1)

Thời gian từ lúc dán đến khi trang dùng được, đo trong Chrome headless. Số "trước" do người đánh giá đo.

| Trường hợp | Trước | Sau |
|---|---|---|
| CSV 1 MB sang JSON | khoảng 7 s | 0,7 s |
| CSV 3,7 MB sang JSON | hơn 25 s | 2,2 s |
| JSON 1 MB / 4 MB, định dạng | chưa đo | 0,2 s / 0,9 s |
| Base64 của 1,8 triệu ký tự | chưa đo | 0,3 s |
| So sánh hai bên 40.000 dòng khác hết | chưa đo | 3,0 s |
| Xử lý văn bản 650.000 ký tự (ô sửa được, không cắt) | chưa đo | 1,6 s |

## Lỗi còn mở

- **Bộ chọn ngày ở Nhắc nhở rộng hơn màn hình 360 px**, nút "Chọn" nằm ngoài màn hình. Có từ trước. Đã thử xếp dọc bằng CSS nhưng phải sửa sâu phần trong của Nebular nên không làm. Cách dùng tạm: gõ thẳng ngày giờ vào ô.
- Tiêu đề cột giờ, phút trong bộ chọn vẫn là "Hr", "Min" vì Nebular không cho đổi ở đây.
- Nhắc nhở lưu với múi giờ `Asia/Ho_Chi_Minh` (tạo qua API) thì ô Múi giờ để trống khi sửa, vì danh sách của Chrome không có tên này. Chưa sửa.

## Kiểm tra bằng trình duyệt

- 12 trang mới đã chụp và xem ở 1366 px và 360 px, trang chủ ở 1366 px. Đã sửa: tràn ngang trang Xử lý văn bản (trùng tên class `layout` với Nebular), vị trí cuộn của mục đang chọn ở sidebar.
- FR-25: chạy với PNG 2000 × 1500 và JPEG 800 × 600 do trình duyệt tạo, cùng một tệp hỏng. PNG ra đúng 1000 × 750; tệp ZIP mở được bằng `unzip -t` và `zipfile` của Python.
- FR-16: nhập 28/02/2024 và 01/03/2024 cho "2 ngày".

## Chưa kiểm tra

| Mục | Lý do |
|---|---|
| Firefox, Safari, điện thoại thật | Chỉ có Chrome headless |
| Ảnh chụp thật có EXIF xoay, ảnh gần 25 MB hoặc 50 triệu điểm ảnh, xuất WebP | Chưa có mẫu; chỉ thử PNG và JPEG |
| Mở tệp CSV tải về bằng Excel | Không mở Excel; chỉ kiểm nội dung bằng test |
| Clipboard thật trên các trang mới, trình đọc màn hình | Chưa thử; script thay `writeText` bằng bản giả |

## Kiểm tra thủ công (T017)

1. Đăng nhập, mở Nhắc nhở, chọn ngày giờ và lưu một nhắc.
2. Nén một ảnh chụp từ điện thoại sang WebP và xem đúng chiều.
3. Tải CSV và mở bằng Excel, xem tiếng Việt và mã có số 0 ở đầu.
