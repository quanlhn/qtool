# Research: Các tiện ích độc lập

Mỗi mục: Quyết định / Lý do / Phương án đã loại. Quy tắc nghiệp vụ xem [spec.md](spec.md).

## R1 — Đo thời lượng bấm giờ (FR-04-W01)

- **Quyết định**: Lưu các mốc `performance.now()`; thời lượng = tổng các đoạn đã chạy + (now − mốc bắt đầu đoạn hiện tại). Tick hiển thị khoảng100 ms chỉ để vẽ lại.
- **Lý do**: Đồng hồ đơn điệu không nhảy khi đổi giờ hệ thống. Tab nền bị giảm tần suất timer, nhưng giá trị tính lại từ mốc nên quay lại vẫn đúng.
- **Đã loại**: Đếm nhịp `setInterval` (trôi khi tab nền); `Date.now()` (nhảy lùi khi đổi giờ).

## R2 — Lịch báo thức và phát hiện bỏ lỡ (FR-04-W02/W05)

- **Quyết định**: Giờ reo là thời điểm tuyệt đối dựng từ ngày + giờ:phút địa phương (`new Date(y, m, d, h, min)`), nên DST được xử lý theo giờ địa phương. Kiểm tra mỗi giây và khi `visibilitychange`; nếu `Date.now() − giờ reo > 60 s` thì chuyển sang bỏ lỡ, ngược lại thì reo.
- **Lý do**: Timer bị dừng khi máy ngủ; lần kiểm tra đầu tiên sau khi tỉnh đo được độ trễ.
- **Đã loại**: Một `setTimeout` dài (không biết đã trễ bao lâu sau khi ngủ); Notification API (ngoài phạm vi, cần quyền).

## R3 — Âm thanh báo thức (FR-04-W03)

- **Quyết định**: Phát bằng Web Audio (oscillator lặp), không cần tệp asset. Dùng `AudioContext` tạo hoặc resume trong thao tác của người dùng (Bật báo thức / Thử âm thanh). Nếu `state` vẫn khác `running` thì coi là bị chặn và hiện thông báo; tín hiệu trực quan luôn bật.
- **Lý do**: Không tăng bundle; xác định được trạng thái bị chặn.
- **Đã loại**: Thẻ `<audio>` với tệp mp3 (thêm asset, chặn autoplay khó phát hiện như nhau).

## R4 — Số học máy tính (FR-15-K01/K02/K05)

- **Quyết định**: Tokenizer + parser đệ quy xuống (expr → term → unary → primary). Giá trị là số thập phân `BigInt` kèm số chữ số thập phân. Cộng/trừ/nhân chính xác; chia làm tròn tới 15 chữ số có nghĩa. Định dạng bỏ số 0 thừa, ký hiệu khoa học khi số mũ ngoài khoảng [−7, 15).
- **Lý do**: `0.1+0.2` ra đúng `0.3`, không cần thư viện. Ngữ pháp đóng nên không bao giờ thực thi mã.
- **Đã loại**: `eval`/`Function` (cấm); số `number` thường rồi làm tròn (vẫn sai ở biên); thư viện decimal.js (thêm dependency cho phạm vi nhỏ).

## R5 — Tính ngày (FR-16-D01–D05)

- **Quyết định**: Đổi ngày ↔ số ngày tuyệt đối bằng thuật toán civil-from-days (lịch Gregory proleptic) trên số nguyên. Kiểm tra hợp lệ bằng số ngày trong tháng + quy tắc năm nhuận.
- **Lý do**: Không phụ thuộc múi giờ/DST. Tránh việc `Date` hiểu năm 0–99 thành 1900+.
- **Đã loại**: `Date` + chia 86 400 000 (lệch 1 ngày quanh DST); thư viện ngày.

## R6 — Epoch (FR-12-P01–P05)

- **Quyết định**: Kiểm tra chuỗi bằng regex số nguyên, chuyển `BigInt`, so với ±8.64e15 ms trước khi tạo `Date`. ISO dùng `toISOString()`. Giờ địa phương dùng `Intl.DateTimeFormat('vi-VN', {timeZoneName:'long'})`, tên múi giờ lấy từ `resolvedOptions().timeZone`.
- **Lý do**: Số lớn hơn 2^53 không mất chính xác trước khi kiểm phạm vi.
- **Đã loại**: `Number()` trực tiếp (làm tròn ngầm số lớn).

## R7 — Ảnh sang Base64 (FR-13-I01–I05)

- **Quyết định**: Đọc 12 byte đầu để nhận chữ ký PNG/JPEG/WebP (RIFF…WEBP). Kiểm tra giải mã được bằng `createImageBitmap`. Dùng `FileReader.readAsDataURL` cho Data URL và lấy phần sau dấu phẩy làm Base64. MIME trong Data URL theo chữ ký, không theo `File.type`. Xem trước bằng chính Data URL.
- **Lý do**: Giữ đúng byte gốc. Từ chối tệp đổi đuôi và ảnh hỏng.
- **Đã loại**: Tin `File.type`/phần mở rộng; tự mã hóa Base64 bằng `btoa` theo từng khối (chậm hơn, không cần thiết).

## R8 — Sinh địa chỉ (FR-14-G01–G04)

- **Quyết định**: Lấy byte từ `crypto.getRandomValues`. MAC: octet đầu `(b | 0x02) & 0xFE`. IPv6: 2 hextet cố định `2001:db8` + 6 hextet ngẫu nhiên, rút gọn theo RFC 5952 (chữ thường, bỏ số 0 đầu, `::` cho chuỗi 0 dài nhất ≥ 2 hextet). Dùng `Set` để loại trùng và sinh lại cho đủ số lượng.
- **Lý do**: API có sẵn, định dạng chuẩn để parse lại trong test.
- **Đã loại**: `Math.random` (chạy được nhưng không lợi gì hơn).

## R9 — Chọn tệp ảnh và tái sử dụng (FR-13-I01, hiến chương IV)

- **Quyết định**: Tách phần hiển thị/chọn/thả của `svg-import-zone` thành `shared/file-drop-zone.component.ts` với input `accept`, `multiple`, nhãn và output `filesSelected`. `svg-import-zone` bọc lại component mới và giữ nguyên API, nên test hiện có vẫn chạy được.
- **Lý do**: Quy ước "đưa tương tác lặp lại vào shared component". Có sẵn nút chọn tệp cho bàn phím.
- **Đã loại**: Sao chép drop zone sang feature ảnh (trùng mã).
