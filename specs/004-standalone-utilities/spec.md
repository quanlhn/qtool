# Feature Specification: Các tiện ích độc lập — bấm giờ/báo thức, BMI, epoch, Base64, sinh địa chỉ, máy tính, tính ngày

**Feature Branch**: `main` (giữ nguyên nhánh hiện tại)
**Feature Directory**: `specs/004-standalone-utilities`
**Created**: 2026-12-08
**Status**: Đã triển khai; kiểm thử tự động PASS, kiểm tra bằng tay (T029) chưa chạy — xem [validation.md](validation.md)
**Input**: "$speckit-specify đọc @docs/SRS-Personal-Toolbox.md, triển khai các chức năng FR-04, FR-05, FR-12 đến FR-17" — đợt3 trong mục6 của SRS: "Các tiện ích độc lập (FR-04, FR-05, FR-12 đến FR-17) — Từng công cụ chạy được từ URL riêng".

## Clarifications

### Session 2026-12-08

- Q: FR-17 (Thông tin hàng ngày qua Telegram) có thuộc feature này không, khi nó cần tài khoản, máy chủ gửi theo lịch, bot Telegram, nguồn tin/thời tiết/lịch âm và dữ liệu FR-02/FR-03? → A: Không (phương án A). FR-17 được tách sang spec riêng, làm sau đợt tài khoản (đợt4). Trong feature này FR-17 giữ là mục popup "chưa phát triển" trong sidebar, không có trang, route, cài đặt hay API. Feature này chỉ gồm7 công cụ cục bộ FR-04, FR-05, FR-12–FR-16.

## User Scenarios & Testing *(mandatory)*

Nguồn nghiệp vụ: [SRS](../../docs/SRS-Personal-Toolbox.md) FR-01 (sidebar/danh mục), FR-04, FR-05, FR-12–FR-17; [hiến chương](../../.specify/memory/constitution.md). Mã yêu cầu bên dưới là phân rã của FR gốc, không thay số FR trong SRS. Các nghiệm thu là kế hoạch kiểm chứng, chưa phải kết quả chạy.

### User Story 1 - Bấm giờ và đặt báo thức trên trang đang mở (Priority: P1)

Khách đo thời gian một việc bằng đồng hồ bấm giờ có tạm dừng/tiếp tục, hoặc đặt một báo thức theo giờ địa phương và nhận tín hiệu khi đến giờ trong lúc trang vẫn mở.

**Why this priority**: Đây là công cụ phức tạp nhất của đợt, có ví dụ nghiệm thu về độ chính xác thời gian, chuyển tab và máy ngủ. Cần chốt hành vi sớm.
**Independent Test**: Mở `/tools/stopwatch-alarm`, chạy chuỗi10s/dừng5s/tiếp tục3s; đặt báo thức1–2 phút sau, chuyển tab, quay lại; thử âm thanh bị chặn và máy ngủ qua giờ reo.

**Acceptance Scenarios**:

1. **US1/AC1 — FR-04-W01**: **Given** đồng hồ bấm giờ ở0, **When** Bắt đầu, chờ10 giây, Tạm dừng5 giây, Tiếp tục3 giây rồi Tạm dừng, **Then** thời lượng hiển thị xấp xỉ13 giây (sai lệch không quá0,2 giây), không tính5 giây tạm dừng.
2. **US1/AC2 — FR-04-W01**: **Given** đồng hồ đang chạy, **When** chuyển sang tab khác30 giây rồi quay lại, **Then** thấy ngay thời lượng thực đã trôi, không bị chậm vì tab ở nền. Đặt lại đưa về0 và trạng thái ban đầu.
3. **US1/AC3 — FR-04-W02**: **Given** bây giờ là14:00, **When** chọn báo thức lúc13:30, **Then** trang đề xuất13:30 ngày mai và hiển thị đầy đủ ngày giờ sẽ reo trước khi bật. Chọn15:00 thì hiển thị15:00 hôm nay.
4. **US1/AC4 — FR-04-W03**: **Given** báo thức đã bật và trang vẫn mở, **When** đến giờ, **Then** có âm thanh và tín hiệu trực quan có chữ (không chỉ màu) cho đến khi bấm Dừng chuông. Tắt báo thức trước giờ reo thì không reo.
5. **US1/AC5 — FR-04-W03/W04**: **Given** trình duyệt chặn phát âm thanh, **When** thử âm thanh hoặc báo thức reo, **Then** trang báo âm thanh bị chặn và vẫn hiển thị tín hiệu trực quan; trang luôn ghi rõ cần giữ trang mở để báo thức hoạt động.
6. **US1/AC6 — FR-04-W05**: **Given** báo thức bật lúc09:00 và máy ngủ từ08:55 đến09:10, **When** trang hoạt động lại, **Then** hiển thị trạng thái "Đã bỏ lỡ báo thức09:00" thay vì reo như đúng giờ; người dùng có thể đóng thông báo hoặc đặt lại.
7. **US1/AC7 — FR-04-W06**: **Given** đồng hồ đang chạy hoặc có báo thức đang bật, **When** chuyển sang công cụ khác hoặc tải lại trang, **Then** có cảnh báo cho phép ở lại; kích hoạt mục chưa phát triển trong sidebar chỉ mở popup, không dừng đồng hồ hoặc tắt báo thức.

---

### User Story 2 - Tính biểu thức số học nhanh (Priority: P1)

Khách nhập biểu thức bằng nút trên màn hình hoặc bàn phím, có số thập phân, số âm, ngoặc và bốn phép tính, rồi nhận kết quả đúng thứ tự ưu tiên.

**Why this priority**: Đây là công cụ dùng thường xuyên, có nghiệm thu rõ và là ranh giới an toàn (không thực thi biểu thức dưới dạng mã).
**Independent Test**: Mở `/tools/calculator`, nhập các biểu thức nghiệm thu bằng bàn phím và bằng chuột; thử chia cho0 và thiếu ngoặc.

**Acceptance Scenarios**:

1. **US2/AC1 — FR-15-K01/K02**: **Given** máy tính trống, **When** nhập `2+3*4` rồi Enter hoặc `=`, **Then** kết quả là14; `(2+3)*4` cho20; `-2*-3` cho6; `0.1+0.2` hiển thị0.3.
2. **US2/AC2 — FR-15-K03**: **Given** đang nhập biểu thức, **When** dùng xóa ký tự hoặc xóa toàn bộ (bằng nút hoặc Backspace/Escape), **Then** biểu thức thay đổi tương ứng; mọi chữ số, toán tử, ngoặc và dấu chấm thập phân nhập được bằng bàn phím.
3. **US2/AC3 — FR-15-K04**: **Given** biểu thức `5/0` hoặc `(2+3`, **When** tính, **Then** nhận hai thông báo riêng "chia cho0" và "thiếu ngoặc"; biểu thức vẫn còn để sửa, không hiện kết quả cũ như kết quả mới.
4. **US2/AC4 — FR-15-K05**: **Given** nhập chuỗi chứa chữ cái hoặc ký hiệu ngoài phạm vi (ví dụ tên hàm), **When** tính, **Then** báo biểu thức không hợp lệ và không thực thi nội dung đó.

---

### User Story 3 - Đổi epoch sang thời gian đọc được (Priority: P1)

Lập trình viên dán một số epoch, thấy đơn vị được đoán, đổi đơn vị nếu cần và đọc thời điểm theo ISO UTC và múi giờ hiển thị.

**Why this priority**: Đây là tra cứu hằng ngày của lập trình viên. Ví dụ nghiệm thu rõ nhưng dễ sai ở số âm và phạm vi.
**Independent Test**: Mở `/tools/epoch`, nhập1700000000, 1700000000000, 0, -1 và một số vượt phạm vi.

**Acceptance Scenarios**:

1. **US3/AC1 — FR-12-P01/P02/P04**: **Given** chế độ Tự động, **When** nhập `1700000000` rồi `1700000000000`, **Then** lần lượt nhận là giây và mili giây, cả hai trả `2023-11-14T22:13:20.000Z` và thời gian tương ứng theo múi giờ hiển thị kèm tên múi giờ.
2. **US3/AC2 — FR-12-P02/P03**: **Given** chế độ Tự động, **When** nhập `-1`, **Then** hiển thị cả hai cách hiểu (giây: `1969-12-31T23:59:59.000Z`, ms: `1969-12-31T23:59:59.999Z`) để chọn, cả hai trước1970. Nhập `0` cho một thời điểm duy nhất `1970-01-01T00:00:00.000Z`.
3. **US3/AC3 — FR-12-P03**: **Given** đơn vị đã được đoán, **When** chọn Giây hoặc Mili giây, **Then** kết quả tính lại theo đơn vị chọn; luôn có cách đổi đơn vị.
4. **US3/AC4 — FR-12-P05**: **Given** nhập số vượt phạm vi ngày hỗ trợ, số thập phân, chữ hoặc để trống, **When** xem kết quả, **Then** có lỗi tương ứng gắn với ô nhập và không hiển thị thời điểm cũ như kết quả của giá trị mới.

---

### User Story 4 - Tính khoảng cách ngày và cộng/trừ ngày (Priority: P1)

Khách tính số ngày giữa hai ngày lịch hoặc tìm ngày sau/trước một số ngày, theo định dạng DD/MM/YYYY.

**Why this priority**: Công cụ độc lập có quy tắc năm nhuận và chiều âm/dương rõ ràng.
**Independent Test**: Mở `/tools/date-calculator`, chạy ba ví dụ nghiệm thu và ngày không hợp lệ31/04/2026.

**Acceptance Scenarios**:

1. **US4/AC1 — FR-16-D01/D02**: **Given** chế độ Khoảng cách, **When** chọn28/02/2024 → 01/03/2024, **Then** kết quả là2 ngày; bật "Tính cả hai ngày" cho3. Cùng ngày cho0, bật tùy chọn cho1.
2. **US4/AC2 — FR-16-D02**: **Given** chế độ Khoảng cách, **When** ngày kết thúc trước ngày bắt đầu (01/03/2024 → 28/02/2024), **Then** kết quả là-2; bật "Tính cả hai ngày" cho-3.
3. **US4/AC3 — FR-16-D03**: **Given** chế độ Cộng/trừ ngày, **When** ngày gốc01/03/2024 và số ngày `-1`, **Then** kết quả29/02/2024; `+365` từ01/01/2023 cho01/01/2024.
4. **US4/AC4 — FR-16-D04**: **Given** nhập31/04/2026, 29/02/2025, chuỗi sai định dạng hoặc số ngày không phải số nguyên, **When** tính, **Then** báo lỗi tại đúng trường, xóa kết quả cũ và giữ giá trị đã nhập để sửa.

---

### User Story 5 - Chuyển ảnh thành Base64 và Data URL (Priority: P2)

Lập trình viên chọn hoặc thả một ảnh PNG/JPEG/WebP, xem trước, rồi sao chép riêng chuỗi Base64 thuần hoặc Data URL để nhúng vào mã.

**Why this priority**: Công cụ độc lập có ràng buộc quyền riêng tư (ảnh không rời trình duyệt) và nghiệm thu khôi phục byte.
**Independent Test**: Mở `/tools/image-base64`, chọn PNG bằng bàn phím, sao chép Data URL, giải mã phần dữ liệu và so byte với tệp gốc; thử tệp sai định dạng và quá giới hạn.

**Acceptance Scenarios**:

1. **US5/AC1 — FR-13-I01/I02/I03**: **Given** chọn một ảnh PNG hợp lệ bằng hộp chọn tệp hoặc kéo thả, **When** xử lý xong, **Then** thấy ảnh xem trước, MIME `image/png`, dung lượng, chuỗi Base64 thuần và Data URL bắt đầu bằng `data:image/png;base64,`. Giải mã phần dữ liệu khôi phục đúng100% byte ban đầu.
2. **US5/AC2 — FR-13-I04**: **Given** đã có kết quả, **When** sao chép Base64 hoặc Data URL, **Then** mỗi nút chỉ sao chép đúng chuỗi của nó và chỉ báo thành công khi sao chép được; nếu clipboard bị chặn thì giữ chuỗi và cho chọn thủ công bằng bàn phím.
3. **US5/AC3 — FR-13-I05**: **Given** giới hạn định dạng và dung lượng hiển thị trước khi chọn, **When** chọn tệp GIF/SVG/PDF, tệp đổi đuôi `.png` nhưng không phải ảnh hỗ trợ, tệp vượt giới hạn hoặc nhiều tệp cùng lúc, **Then** từ chối với lý do cụ thể, không tạo kết quả cho tệp đó và giữ nguyên kết quả hợp lệ đang hiển thị.
4. **US5/AC4 — FR-COM-04**: **Given** kiểm tra network khi chọn ảnh và sao chép, **When** thực hiện luồng trên, **Then** không có nội dung ảnh hoặc chuỗi kết quả gửi lên mạng, log hay URL.

---

### User Story 6 - Sinh địa chỉ MAC/IPv6 mẫu (Priority: P2)

Lập trình viên cần nhiều địa chỉ mẫu không trùng để làm dữ liệu thử, chọn loại và số lượng rồi sao chép toàn bộ.

**Why this priority**: Công cụ độc lập, nghiệm thu đếm/parse được tự động.
**Independent Test**: Mở `/tools/address-generator`, sinh100 MAC và100 IPv6, kiểm tra dòng/trùng/parse; thử0, 2.5, 101.

**Acceptance Scenarios**:

1. **US6/AC1 — FR-14-G01/G02/G03**: **Given** chọn MAC và số lượng100, **When** sinh, **Then** có đúng100 dòng khác nhau, mỗi dòng sáu octet hex hai chữ số, là địa chỉ unicast quản trị cục bộ.
2. **US6/AC2 — FR-14-G02/G03**: **Given** chọn IPv6 và số lượng100, **When** sinh, **Then** có đúng100 dòng khác nhau, mỗi dòng parse được là IPv6 thuộc dải tài liệu `2001:db8::/32`.
3. **US6/AC3 — FR-14-G04**: **Given** đã có kết quả, **When** bấm sao chép toàn bộ, **Then** clipboard nhận mọi địa chỉ, mỗi địa chỉ một dòng; clipboard bị chặn thì cho chọn thủ công.
4. **US6/AC4 — FR-14-G01**: **Given** nhập số lượng `0`, `2.5`, `101` hoặc để trống, **When** sinh, **Then** báo lỗi tại ô số lượng và không thay kết quả trước đó bằng danh sách sai.

---

### User Story 7 - Tính chỉ số BMI (Priority: P2)

Khách nhập cân nặng và chiều cao để xem ngay chỉ số BMI.

**Why this priority**: Công cụ đơn giản nhất, giá trị độc lập nhưng thấp hơn các công cụ trên.
**Independent Test**: Mở `/tools/bmi`, nhập65 kg và170 cm; đổi chiều cao thành0.

**Acceptance Scenarios**:

1. **US7/AC1 — FR-05-B01/B02**: **Given** ô cân nặng (kg) và chiều cao (cm) có đơn vị bên cạnh, **When** nhập65 và170, **Then** hiển thị BMI22,5 (làm tròn một chữ số thập phân), chỉ chỉ số, không phân loại.
2. **US7/AC2 — FR-05-B03**: **Given** đang hiển thị kết quả22,5, **When** đổi chiều cao thành0, số âm hoặc chuỗi không phải số, **Then** báo lỗi tại ô chiều cao và xóa kết quả cũ.
3. **US7/AC3 — FR-05-B01**: **Given** nhập `65,5` hoặc `65.5`, **When** tính, **Then** cả hai được hiểu là65,5 kg.

---

### Edge Cases

- **Bấm giờ**: bấm Bắt đầu/Tạm dừng liên tục nhanh không làm lệch hoặc âm thời lượng. Chạy hơn24 giờ vẫn hiển thị đúng giờ. Đổi giờ hệ thống trong lúc chạy không làm thời lượng nhảy lùi.
- **Báo thức**: chọn giờ trùng phút hiện tại được coi là đã qua và đề xuất ngày kế tiếp. Ngày chuyển giờ mùa hè (nếu thiết bị dùng múi giờ có DST) vẫn hiển thị đúng ngày giờ sẽ reo theo giờ địa phương. Báo thức đã reo và đã dừng chuyển về trạng thái tắt, không tự lặp.
- **Máy tính**: biểu thức rỗng, toán tử cuối (`2+`), hai toán tử liên tiếp (`2*/3`), nhiều dấu chấm (`1.2.3`), ngoặc rỗng `()` và kết quả rất lớn/rất nhỏ đều có thông báo hoặc cách hiển thị xác định. Không phát sinh "NaN"/"Infinity" thô.
- **Epoch**: dấu cách đầu/cuối được bỏ qua. Số không ở đầu không tính vào số chữ số khi đoán đơn vị. Số có đúng10 hoặc13 chữ số nhưng một cách hiểu vượt phạm vi vẫn hiển thị cách hiểu hợp lệ còn lại.
- **Tính ngày**: hai ngày cách nhau qua nhiều năm nhuận/thế kỷ (năm1900 không nhuận, năm2000 nhuận). Kết quả cộng/trừ vượt khỏi phạm vi năm hỗ trợ báo lỗi.
- **Base64**: ảnh0 byte hoặc hỏng phần dữ liệu ảnh nhưng có chữ ký hợp lệ. Tệp đúng giới hạn dung lượng được nhận, vượt1 byte bị từ chối. Chuỗi kết quả dài cuộn trong vùng riêng, không làm trang tràn ngang ở360px.
- **Sinh địa chỉ**: sinh lại nhiều lần liên tiếp mỗi lần cho một lô mới, trong lô không trùng. Số lượng có dấu cách hoặc số0 ở đầu (`007`) được chấp nhận như7.
- **BMI**: giá trị cực nhỏ hoặc cực lớn nhưng dương vẫn tính được và hiển thị một chữ số thập phân. Chỉ nhập một ô thì chưa hiển thị kết quả, không báo lỗi khi ô kia còn trống chưa chạm tới.
- **Chung**: mở trực tiếp URL của từng công cụ hoặc tải lại đều mở đúng trang. Mất mạng sau khi trang đã tải không ảnh hưởng thao tác của các công cụ cục bộ.

## Requirements *(mandatory)*

### Functional Requirements

#### Bấm giờ và báo thức — FR-04

- **FR-04-W01**: Đồng hồ bấm giờ PHẢI có Bắt đầu, Tạm dừng, Tiếp tục và Đặt lại, chỉ cho thao tác hợp lệ với trạng thái hiện tại. Thời lượng tính từ các mốc thời gian thực, không bằng cách đếm nhịp, hiển thị tối thiểu tới phần mười giây. Tab nền, chuyển tab hoặc đổi giờ hệ thống không làm thời lượng lệch hay nhảy lùi.
- **FR-04-W02**: Báo thức PHẢI cho chọn giờ:phút theo giờ địa phương của thiết bị và hiển thị đầy đủ ngày, giờ, múi giờ sẽ reo trước và sau khi bật. Giờ đã qua (kể cả trùng phút hiện tại) được đề xuất sang ngày kế tiếp. Có bật/tắt; bản đầu có một báo thức, không lặp lại.
- **FR-04-W03**: Khi đến giờ, báo thức PHẢI phát âm thanh và hiển thị tín hiệu trực quan có chữ cho đến khi người dùng Dừng chuông. Có nút thử âm thanh. Khi trình duyệt chặn âm thanh, vẫn hiển thị tín hiệu trực quan và báo rõ âm thanh bị chặn.
- **FR-04-W04**: Trang PHẢI ghi rõ báo thức chỉ hoạt động khi trang còn mở trên thiết bị, không hứa reo khi trang đã đóng hoặc máy ngủ.
- **FR-04-W05**: Nếu thời điểm reo trôi qua khi trang không hoạt động (máy ngủ, tab bị tạm dừng) và trang chỉ phát hiện muộn hơn60 giây, PHẢI hiển thị trạng thái bỏ lỡ kèm giờ dự kiến thay vì reo như đúng giờ.
- **FR-04-W06**: Trạng thái bấm giờ và báo thức chỉ tồn tại khi trang đang mở. Rời công cụ hoặc tải lại khi đồng hồ đang chạy hay báo thức đang bật PHẢI có cảnh báo cho phép ở lại. Popup của mục chưa phát triển không được làm mất trạng thái.

#### BMI — FR-05

- **FR-05-B01**: Có hai ô cân nặng (kg) và chiều cao (cm), đơn vị hiển thị cạnh ô. Nhận số thập phân dùng dấu phẩy hoặc dấu chấm; cả hai PHẢI là số dương.
- **FR-05-B02**: BMI = kg / (cm / 100)², làm tròn một chữ số thập phân theo quy tắc làm tròn nửa lên, hiển thị theo định dạng số tiếng Việt (ví dụ 22,5). Chỉ hiển thị chỉ số, không phân loại hay lời khuyên.
- **FR-05-B03**: Giá trị không hợp lệ PHẢI báo lỗi tại đúng ô và xóa kết quả cũ. Kết quả chỉ hiển thị khi cả hai ô hợp lệ.

#### Tra epoch — FR-12

- **FR-12-P01**: Nhận số nguyên có thể âm (bỏ qua khoảng trắng đầu/cuối), có ba chế độ Tự động/Giây/Mili giây.
- **FR-12-P02**: Ở chế độ Tự động, trị tuyệt đối có10 chữ số (không tính số0 ở đầu) được hiểu là giây, 13 chữ số là mili giây. Độ dài khác hiển thị cả hai cách hiểu hợp lệ để người dùng chọn. Khi hai cách hiểu cùng một thời điểm (số0) chỉ hiển thị một kết quả.
- **FR-12-P03**: Luôn cho đổi đơn vị vì số chữ số chỉ là suy đoán. Kết quả cập nhật theo đơn vị đang chọn.
- **FR-12-P04**: Kết quả gồm thời điểm ISO8601 UTC có mili giây và thời gian theo múi giờ của thiết bị kèm tên múi giờ.
- **FR-12-P05**: Phạm vi hỗ trợ là ±8.640.000.000.000.000 mili giây quanh1970-01-01T00:00:00Z (±100 triệu ngày). Giá trị ngoài phạm vi, không phải số nguyên hoặc trống PHẢI báo lỗi tại ô, không hiển thị kết quả cũ cho giá trị mới.

#### Ảnh sang Base64 — FR-13

- **FR-13-I01**: Nhận một ảnh PNG, JPEG hoặc WebP qua hộp chọn tệp (dùng được bằng bàn phím) hoặc kéo thả. Định dạng và giới hạn dung lượng (5 MB) PHẢI hiển thị trước khi chọn.
- **FR-13-I02**: Định dạng PHẢI xác định theo nội dung tệp, không chỉ theo tên/đuôi tệp. Hiển thị ảnh xem trước, MIME và dung lượng.
- **FR-13-I03**: Kết quả gồm chuỗi Base64 thuần và Data URL có tiền tố đúng MIME; giải mã PHẢI khôi phục đúng từng byte của tệp gốc. Xử lý hoàn toàn trên trình duyệt.
- **FR-13-I04**: Hai kết quả có nút sao chép riêng, theo FR-COM-05. Chuỗi dài nằm trong vùng cuộn riêng.
- **FR-13-I05**: Tệp sai định dạng, ảnh hỏng, vượt giới hạn hoặc chọn nhiều tệp PHẢI bị từ chối kèm lý do, không tạo kết quả và không xóa kết quả hợp lệ đang hiển thị.

#### Sinh địa chỉ mẫu — FR-14

- **FR-14-G01**: Chọn loại MAC hoặc IPv6 và số lượng là số nguyên từ1 đến100. Số lượng không hợp lệ PHẢI báo lỗi tại ô và không thay kết quả trước đó.
- **FR-14-G02**: MAC là địa chỉ unicast quản trị cục bộ, sáu octet hex hai chữ số phân cách bằng dấu hai chấm. IPv6 thuộc dải tài liệu `2001:db8::/32`, viết dạng rút gọn chuẩn.
- **FR-14-G03**: Mọi địa chỉ trong một lần sinh PHẢI khác nhau. Mỗi địa chỉ một dòng.
- **FR-14-G04**: Có sao chép toàn bộ kết quả theo FR-COM-05.

#### Máy tính — FR-15

- **FR-15-K01**: Hỗ trợ số thập phân (dấu chấm), số âm, ngoặc, cộng/trừ/nhân/chia. Nhân/chia ưu tiên trước cộng/trừ, cùng mức tính từ trái sang phải.
- **FR-15-K02**: Phép tính thập phân PHẢI cho kết quả như tính tay ở các ví dụ nghiệm thu (0.1+0.2 hiển thị0.3). Kết quả hiển thị tối đa15 chữ số có nghĩa, bỏ số0 thừa; giá trị rất lớn/rất nhỏ dùng ký hiệu khoa học.
- **FR-15-K03**: Có xóa ký tự, xóa toàn bộ và nhập toàn bộ bằng bàn phím: chữ số, `+ - * /`, ngoặc, dấu chấm, Enter hoặc `=` để tính, Backspace xóa ký tự, Escape xóa toàn bộ. Thao tác bằng nút trên màn hình cho cùng kết quả.
- **FR-15-K04**: Chia cho0, thiếu/thừa ngoặc và biểu thức chưa hoàn chỉnh PHẢI có thông báo riêng; biểu thức được giữ để sửa và không hiển thị kết quả cũ như kết quả mới.
- **FR-15-K05**: Biểu thức PHẢI được phân tích theo ngữ pháp số học giới hạn ở trên, không bao giờ thực thi như mã. Ký tự ngoài ngữ pháp bị báo là không hợp lệ.

#### Tính ngày — FR-16

- **FR-16-D01**: Có hai chế độ Khoảng cách và Cộng/trừ ngày. Ngày nhập và hiển thị dạng DD/MM/YYYY, năm từ0001 đến9999.
- **FR-16-D02**: Khoảng cách = ngày kết thúc − ngày bắt đầu theo ngày lịch. Cùng ngày bằng0, đảo chiều cho số âm. "Tính cả hai ngày" cộng1 vào độ lớn và giữ dấu (cùng ngày bằng1).
- **FR-16-D03**: Cộng/trừ nhận ngày gốc và số nguyên có dấu, trả ngày kết quả dạng DD/MM/YYYY.
- **FR-16-D04**: Ngày không tồn tại (31/04, 29/02 năm không nhuận), sai định dạng, ngoài phạm vi năm hoặc số ngày không phải số nguyên PHẢI báo lỗi tại trường, xóa kết quả cũ và giữ giá trị nhập.
- **FR-16-D05**: Phép tính theo ngày lịch, độc lập với giờ trong ngày, múi giờ và giờ mùa hè.

#### Thông tin hàng ngày qua Telegram — FR-17 (ngoài phạm vi)

- **FR-17-T01**: FR-17 không được triển khai trong feature này. Mục FR-17 trong sidebar PHẢI tiếp tục là nút mở popup "Thông tin hàng ngày qua Telegram chưa được phát triển" theo FR-01-N04, không có route, trang cài đặt, lưu cục bộ hay API. Trang chủ và ô tìm chức năng không liệt kê FR-17.

#### Quy tắc chung trong phạm vi

- **FR-COM-04 (FR-04, FR-05, FR-12–FR-16)**: Dữ liệu nhập (biểu thức, ảnh, chỉ số cơ thể, ngày, epoch, địa chỉ sinh ra, cài đặt báo thức) PHẢI xử lý trên thiết bị, không gửi mạng/log/telemetry/URL; không cần tài khoản. Sau khi trang đã tải, thao tác không cần kết nối.
- **FR-COM-05 (FR-13, FR-14)**: Sao chép chỉ báo thành công khi thực hiện được. Khi lỗi, giữ nội dung và cho chọn thủ công bằng bàn phím.
- **FR-COM-06 (FR-04, FR-05, FR-12–FR-16)**: Mọi trang dùng khung trang chung, có tiêu đề, nhãn trường, lỗi gắn với trường, focus nhìn thấy, thao tác chính bằng bàn phím. Trạng thái không chỉ thể hiện bằng màu. Ở360px không tràn ngang; kết quả dài cuộn riêng.
- **FR-COM-07 (FR-01-N01–N07)**: Mỗi công cụ hoàn thành PHẢI có URL trực tiếp ổn định (`/tools/stopwatch-alarm`, `/tools/bmi`, `/tools/epoch`, `/tools/image-base64`, `/tools/address-generator`, `/tools/calculator`, `/tools/date-calculator`). Mục sidebar tương ứng chuyển từ popup thành liên kết có đánh dấu đang chọn; trang chủ và ô tìm chức năng liệt kê chúng từ cùng danh mục. Sau feature có14 mục hoạt động (FR-01, FR-04–FR-16 trừ FR-02/FR-03) và3 mục popup (FR-02, FR-03, FR-17). Sidebar vẫn đúng17 mục/4 nhóm.

### Key Entities *(include if feature involves data)*

- **Phiên bấm giờ**: trạng thái (chưa chạy/đang chạy/tạm dừng), các mốc bắt đầu/tạm dừng, tổng thời lượng đã tích lũy. Chỉ tồn tại khi trang mở.
- **Báo thức**: giờ:phút địa phương, ngày giờ sẽ reo đã tính, trạng thái (tắt/bật/đang reo/bỏ lỡ). Một báo thức mỗi trang.
- **Lần tính BMI**: cân nặng kg, chiều cao cm, chỉ số hoặc lỗi theo trường.
- **Giá trị epoch**: số nhập, chế độ, các cách hiểu hợp lệ, đơn vị đang chọn, thời điểm ISO UTC và giờ địa phương kèm múi giờ.
- **Ảnh đã chọn**: tên, MIME xác định từ nội dung, dung lượng, xem trước, Base64 thuần và Data URL. Không lưu sau khi rời trang.
- **Lô địa chỉ**: loại MAC/IPv6, số lượng, danh sách địa chỉ không trùng.
- **Biểu thức máy tính**: chuỗi nhập, kết quả hoặc loại lỗi (chia0/ngoặc/chưa hoàn chỉnh/không hợp lệ).
- **Phép tính ngày**: chế độ, ngày bắt đầu/kết thúc hoặc ngày gốc + số ngày, tùy chọn tính cả hai ngày, kết quả hoặc lỗi theo trường.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001 — FR-04**: Chuỗi10s chạy/5s dừng/3s chạy cho13 giây ±0,2 giây. Sau30 giây ở tab nền, thời lượng hiển thị đúng ngay khi quay lại. Báo thức đặt sẵn reo trong vòng1 giây sau giờ đã định khi trang mở. Máy ngủ qua giờ reo cho trạng thái bỏ lỡ trong cả3 lần thử.
- **SC-002 — FR-15**: Cả4 biểu thức nghiệm thu (`2+3*4`=14, `(2+3)*4`=20, `0.1+0.2`=0.3, `-2*-3`=6) đúng bằng cả chuột và bàn phím. Chia cho0 và thiếu ngoặc cho hai thông báo khác nhau, biểu thức còn nguyên.
- **SC-003 — FR-12**: `1700000000` và `1700000000000` tự nhận hai đơn vị khác nhau và cùng trả `2023-11-14T22:13:20.000Z`. `-1` cho chọn giây/ms với kết quả trước1970. Giá trị ngoài phạm vi báo lỗi.
- **SC-004 — FR-16**: 28/02/2024→01/03/2024 = 2 (tính cả hai đầu = 3); 01/03/2024 − 1 = 29/02/2024; 31/04/2026 bị từ chối.
- **SC-005 — FR-13**: PNG cho Data URL bắt đầu `data:image/png;base64,`, giải mã khớp100% byte với tệp gốc. JPEG và WebP cho MIME đúng. Mọi tệp sai định dạng/quá giới hạn trong bộ thử bị từ chối kèm lý do.
- **SC-006 — FR-14**: Sinh100 địa chỉ mỗi loại cho đúng100 dòng khác nhau, parse được theo đúng loại; MAC đều là unicast quản trị cục bộ, IPv6 đều thuộc `2001:db8::/32`. Số lượng0, 2.5, 101 đều báo lỗi.
- **SC-007 — FR-05**: 65 kg và170 cm cho22,5. Chiều cao0 báo lỗi tại ô và xóa kết quả cũ.
- **SC-008 — FR-COM-04–07**: Qua mọi luồng nghiệm thu, network/URL/log không chứa dữ liệu người dùng nhập. Mỗi công cụ mở đúng từ URL trực tiếp, reload, sidebar (click và Tab/Enter, mở rộng và thu gọn) và ô tìm chức năng. Sidebar có đúng14 liên kết hoạt động và3 popup; FR-17 mở popup bằng click và Enter/Space, không đổi URL. Mọi thao tác chính hoàn thành bằng bàn phím; ở360px không tràn ngang.

## Assumptions

- Một feature duy nhất theo đợt3 của SRS, gồm FR-04, FR-05, FR-12–FR-16. FR-17 tách sang spec riêng sau đợt tài khoản (Clarifications 2026-12-08). Bước specify chỉ tạo tài liệu, chưa triển khai mã, plan hay tasks. Không thêm tài khoản, API hoặc lưu trữ máy chủ.
- Theo bảng quyền truy cập trong SRS ("Không cần lưu nội dung nhập"), các công cụ không khôi phục dữ liệu nhập sau khi tải lại. Bấm giờ/báo thức không được lưu qua reload; có cảnh báo rời trang thay thế (FR-04-W06).
- Báo thức bản đầu: một báo thức, không lặp, theo giờ địa phương của thiết bị; ngưỡng bỏ lỡ60 giây. Âm thanh khi đóng trang, thông báo hệ điều hành hay nhiều báo thức nằm ngoài phạm vi.
- Epoch hiển thị theo múi giờ của thiết bị; chọn múi giờ khác ngoài phạm vi bản đầu. Phạm vi ±100 triệu ngày là phạm vi ngày chuẩn của nền web.
- Giới hạn ảnh5 MB là đề xuất bản đầu ("giới hạn đã hiển thị trước khi chọn" trong SRS chưa nêu số). Một tệp mỗi lần.
- Máy tính dùng dấu chấm thập phân như ví dụ SRS (`0.3`); BMI hiển thị dấu phẩy như ví dụ SRS (`22,5`). Không hỗ trợ phần trăm, lũy thừa, nhân ngầm (`2(3)`) hay lịch sử phép tính.
- Tính ngày dùng lịch Gregory cho toàn phạm vi năm0001–9999; nhập bằng ô văn bản DD/MM/YYYY, có thể thêm bộ chọn ngày nếu vẫn dùng bàn phím được.
- MAC/IPv6 sinh ngẫu nhiên phục vụ dữ liệu mẫu, không yêu cầu độ ngẫu nhiên mật mã. MAC chữ thường, IPv6 dạng rút gọn chuẩn.
- Phụ thuộc layout, sidebar17 mục, danh mục chung và ô tìm chức năng của feature003. SRS đã được đồng bộ phân rã mã FR, các mặc định trên và việc tách FR-17 khỏi đợt3, theo nguyên tắc VI của hiến chương.
- Mâu thuẫn email/username và kênh nhắc nhở web/FCM vẫn chưa được chốt. Spec này không tự chọn phương án.
