# Feature Specification: Sidebar đầy đủ và bộ công cụ SVG, HTML/CSS, entity, regex

**Feature Branch**: `main` (giữ nguyên nhánh hiện tại)
**Feature Directory**: `specs/003-grouped-sidebar-tools`
**Created**: 2026-12-08
**Status**: Ready for planning — đặc tả đã kiểm tra, chưa triển khai
**Input**: Sidebar đủ17 chức năng trong SRS, chia nhóm; chức năng chưa phát triển mở popup và không chuyển trang. Triển khai FR-07–FR-11; thêm nút dưới từng SVG trong thư viện để mở editor với đúng SVG đã chọn.

## Clarifications

### Session 2026-12-08

- Q: Tab/Enter trong US1/AC2 là phím bàn phím; có cần mở chức năng bằng click chuột nữa không? → A: Có. Mỗi mục sidebar đang hoạt động phải mở được bằng click chuột hoặc bằng bàn phím (Tab để đưa focus tới mục, Enter để mở); kiểm tra riêng cả hai cách. Mục chưa phát triển mở popup bằng click chuột hoặc Enter/Space và không chuyển trang.
- Q: Ô tìm chức năng nằm ở đâu? → A: Bên phải header chung, xuất hiện trên mọi trang. Giữ cách tìm tên/từ khóa không dấu và chỉ trả công cụ có trang hoạt động; gõ tìm kiếm không tự chuyển trang.

## User Scenarios & Testing *(mandatory)*

Nguồn nghiệp vụ: [SRS](../../docs/SRS-Personal-Toolbox.md), FR-01, phần kết nối FR-06 và FR-07–FR-11; [hiến chương](../../.specify/memory/constitution.md). Mã yêu cầu bên dưới là phân rã của FR gốc, không thay số FR trong SRS. Các nghiệm thu sau là kế hoạch kiểm chứng, chưa phải kết quả chạy.

### User Story 1 - Khám phá đủ chức năng qua sidebar có nhóm (Priority: P1)

Khách thấy toàn bộ17 chức năng theo4 nhóm, mở được trang đã có và nhận thông báo rõ ràng khi chọn chức năng chưa phát triển. Người dùng đang soạn dữ liệu không mất công việc khi thử một mục chưa có.

**Why this priority**: Đây là lối vào thống nhất cho công cụ đang có và năm công cụ mới.
**Independent Test**: Không cần dữ liệu SVG: đếm17 mục theo bảng phạm vi, mở mục đang có, kích hoạt từng mục chưa có, kiểm tra popup/URL/focus ở sidebar mở và thu gọn.

**Acceptance Scenarios**:

1. **US1/AC1 — FR-01-N01/N02**: **Given** khách mở bất kỳ trang nào, **When** xem sidebar mở rộng, **Then** có đúng17 mục chức năng theo bảng phân nhóm, mỗi mục xuất hiện đúng1 lần; Trang chủ là mục FR-01, không có mục Trang chủ thứ18.
2. **US1/AC2 — FR-01-N03/N05**: **Given** đang ở Trang chủ, **When** click chuột vào mục Regex tester trong sidebar hoặc dùng bàn phím (nhấn Tab để đưa focus tới mục, rồi nhấn Enter để mở), **Then** đến đúng URL của tester, mục đó được đánh dấu đang chọn; reload vẫn mở đúng tester. Kiểm tra riêng cả click chuột và bàn phím cho từng công cụ đã phát triển, ở sidebar mở rộng và thu gọn.
3. **US1/AC3 — FR-01-N04/N06**: **Given** editor đang có thay đổi, **When** click hoặc Enter/Space vào Nhắc nhở chưa phát triển, **Then** popup ghi “Nhắc nhở chưa được phát triển”, URL/trang/mục đang chọn/nội dung nháp giữ nguyên; không chuyển đến đăng nhập hoặc trang trống.
4. **US1/AC4 — FR-01-N04/N05**: **Given** popup đang mở, **When** đóng bằng nút Đóng hoặc Escape, **Then** focus trở về mục đã gọi popup; Tab không thoát ra nội dung phía sau khi popup còn mở. Kích hoạt lặp lại không chồng nhiều popup.
5. **US1/AC5 — FR-01-N05**: **Given** sidebar thu gọn hoặc màn hình360px, **When** duyệt đủ17 mục bằng bàn phím, **Then** vẫn biết tên/nhóm/trạng thái từng mục; focus nhìn thấy, có thể cuộn đến mục cuối, nội dung chính vẫn dùng được và body không tràn ngang.
6. **US1/AC6 — FR-01-N02/N06/N07**: **Given** đang ở bất kỳ trang nào, **When** nhập tên/từ khóa không dấu vào ô tìm chức năng bên phải header chung, **Then** thấy kết quả chỉ gồm công cụ đã có trang, không tự chuyển trang khi gõ; tên/nhóm/quyền/trạng thái nhất quán với sidebar. Chọn kết quả bằng click chuột hoặc bàn phím mới mở công cụ tương ứng; không khớp có thông báo/xóa tìm kiếm. Các mục chưa phát triển vẫn thấy trong sidebar đầy đủ, không có liên kết giả trong kết quả tìm kiếm. Ở360px ô tìm kiếm vẫn dùng được trong header, không tràn ngang.

---

### User Story 2 - Chỉnh đúng SVG từ thư viện hoặc thiết bị (Priority: P1)

Khách chọn SVG cụ thể, chỉnh thuộc tính cơ bản, hoàn tác và mang bản chỉnh ra dùng; có thể lưu thành mục mới mà bản gốc vẫn còn nguyên.

**Why this priority**: Hoàn tất luồng sử dụng thư viện và yêu cầu kết nối trực tiếp người dùng nêu.
**Independent Test**: Nhập hai SVG cùng tên nhưng hình khác, mở từng nút Chỉnh sửa; thử icon hai màu, hoàn tác, xuất/mở lại và lưu bản mới. Có thể kiểm tra editor riêng bằng chọn tệp từ máy.

**Acceptance Scenarios**:

1. **US2/AC1 — FR-06-E01/E02, FR-07-E01**: **Given** thư viện có hai arrow.svg khác ID/hình, **When** chọn nút Chỉnh sửa bên dưới một card, **Then** mở editor với đúng nội dung của ID đó làm bản ban đầu, không yêu cầu chọn lại tệp; bản kia không bị mở nhầm. Reload URL editor tải lại đúng bản gốc của ID đã chọn nếu còn tồn tại.
2. **US2/AC2 — FR-07-E01/E02**: **Given** mở editor trực tiếp không có mục nguồn, **When** chọn một SVG tĩnh an toàn từ thiết bị, **Then** thấy preview và các phần tử có thể chỉnh; hủy chọn tệp không xóa tài liệu đang mở.
3. **US2/AC3 — FR-07-E03/E04**: **Given** icon có hai path màu khác nhau, **When** chọn path thứ nhất và đổi fill, stroke, độ dày nét rồi đổi kích thước ảnh, **Then** preview phản ánh thay đổi; path thứ hai và các thuộc tính không chỉnh được giữ nguyên. Khóa tỷ lệ của ảnh200×100: đổi rộng400 cho cao200; tắt khóa cho phép đặt400×150.
4. **US2/AC4 — FR-07-E05/E06**: **Given** vừa đổi màu path, **When** hoàn tác, **Then** khôi phục màu trước đó; tải SVG rồi mở lại cho cùng kết quả hiển thị. Bản nguồn trong thư viện vẫn nguyên bytes.
5. **US2/AC5 — FR-07-E06/E07, FR-06-E03**: **Given** tài liệu chỉnh hợp lệ, **When** chọn Lưu thành mục mới và nhận xác nhận lưu cục bộ, **Then** thư viện có thêm1 ID với preview/nội dung bản chỉnh; ID và bytes của mục nguồn không đổi. Lưu lỗi giữ bản đang chỉnh, báo chưa lưu, cho thử lại và không để mục thiếu preview/nội dung.
6. **US2/AC6 — FR-07-E02/E03**: **Given** SVG chứa gradient, nhóm, transform hoặc phần không chỉnh được nhưng an toàn trong phạm vi hỗ trợ, **When** thay độ dày stroke của một phần tử được hỗ trợ, **Then** các gradient/tham chiếu/thuộc tính khác giữ nguyên; phần không chỉnh được có giải thích, không tự chuyển thành màu đơn hoặc bỏ cấu trúc.
7. **US2/AC7 — FR-07-E02/E08**: **Given** SVG hỏng, có script/sự kiện/tài nguyên ngoài hoặc cấu trúc ngoài phạm vi hỗ trợ, **When** mở hoặc kiểm tra bản xuất/lưu, **Then** báo đúng nhóm không hợp lệ/không an toàn/chưa hỗ trợ, không preview/lưu bản bị từ chối và không thay bản đang chỉnh bằng nội dung hỏng.
8. **US2/AC8 — FR-06-E02, FR-07-E08**: **Given** mục nguồn đã bị xóa, khác trình duyệt hoặc đọc cục bộ lỗi, **When** mở URL editor có ID nguồn, **Then** báo nguồn không có hoặc không đọc được tương ứng; có cách quay lại thư viện/chọn tệp/thử lại phù hợp, không lấy mục khác làm mặc định.
9. **US2/AC9 — FR-07-E09**: **Given** có chỉnh sửa chưa xuất/lưu, **When** chuyển công cụ, chọn tài liệu khác hoặc tải lại, **Then** có cảnh báo cho phép ở lại giữ nháp hoặc tiếp tục rời; kích hoạt chức năng chưa phát triển chỉ mở popup, không kích hoạt rời editor.

---

### User Story 3 - Lấy mẫu HTML/CSS có preview khớp mã xuất (Priority: P2)

Khách chọn mẫu Button, Input hoặc Table, xem biến thể và sao chép HTML/CSS để dùng trong trang riêng.

**Why this priority**: Cung cấp mẫu có thể dùng ngay theo FR-08, độc lập với SVG/regex.
**Independent Test**: Sao chép từng mẫu vào trang trống; đối chiếu preview, đặc biệt colspan/rowspan và trường hợp clipboard bị chặn.

**Acceptance Scenarios**:

1. **US3/AC1 — FR-08-T01/T02**: **Given** mở Mẫu HTML/CSS, **When** chọn các biến thể Button primary/outline/disabled, Input mặc định/lỗi/disabled hoặc Table cơ bản/colspan/rowspan, **Then** preview và hai vùng HTML/CSS luôn ứng với biến thể đang chọn.
2. **US3/AC2 — FR-08-T02/T03**: **Given** chọn Table với tiêu đề gộp hai cột hoặc ô dữ liệu gộp dọc, **When** copy HTML và CSS sang trang HTML trống, **Then** số hàng, ô gộp và kiểu hiển thị khớp preview; CSS của mẫu không đổi kiểu nội dung ngoài lớp mẫu.
3. **US3/AC3 — FR-08-T03, FR-COM-02**: **Given** có hai vùng mã, **When** copy từng vùng, **Then** nhận đúng mã vùng đó và chỉ báo thành công sau copy được; nếu bị chặn thì giữ mã, cho chọn/sao chép bằng bàn phím. Ở360px mã/bảng cuộn riêng.

---

### User Story 4 - Tra cứu và sao chép ký tự HTML (Priority: P2)

Khách tìm ký tự bằng tên, ký tự hoặc mã rồi lấy đúng chuỗi entity, kể cả ký tự không nhìn thấy.

**Why this priority**: Công cụ nhỏ độc lập, giải quyết tra cứu chính xác FR-09.
**Independent Test**: Tìm nbsp, &, mã160; copy rồi dán vào trình soạn văn bản thuần và kiểm tra ký tự thực nhận.

**Acceptance Scenarios**:

1. **US4/AC1 — FR-09-H01/H02**: **Given** mở Ký tự HTML, **When** tìm “nbsp”, “160” hoặc “&#160;”, **Then** thấy mục khoảng trắng không ngắt dòng với tên giải thích, entity `&nbsp;` và mã số `&#160;`; ký tự vô hình có nhãn thay vì ô trống không giải thích.
2. **US4/AC2 — FR-09-H02/H03**: **Given** tìm ký tự & hoặc tên amp, **When** copy entity có tên hoặc mã số, **Then** nhận lần lượt chuỗi `&amp;` hoặc `&#38;`, không phải ký tự đã được giải mã. Copy `&nbsp;` cho đúng6 ký tự.
3. **US4/AC3 — FR-09-H02/H03, FR-COM-02**: **Given** truy vấn không khớp hoặc clipboard bị chặn, **When** xem kết quả, **Then** có empty và cách xóa lọc; copy lỗi có cách chọn chuỗi thủ công, không báo thành công giả.

---

### User Story 5 - Chọn mẫu regex và thử ngay (Priority: P2)

Khách hiểu mục đích/giới hạn một mẫu trước khi sao chép hoặc chuyển sang tester có sẵn dữ liệu.

**Why this priority**: FR-10 tạo lối vào thực tế cho FR-11; danh mục có thể kiểm tra độc lập bằng nội dung/copy.
**Independent Test**: Kiểm tra bốn mẫu, các ví dụ đúng/sai và chuyển từng mẫu sang tester; đối chiếu pattern/flags/text.

**Acceptance Scenarios**:

1. **US5/AC1 — FR-10-R01/R02**: **Given** mở Thư viện regex, **When** chọn hex màu/IPv4/chuỗi số/định dạng ngày, **Then** mỗi mẫu có mục đích, pattern, flags, ví dụ khớp/không khớp và phạm vi áp dụng, Copy và Thử ngay.
2. **US5/AC2 — FR-10-R02/R03, FR-11-X01**: **Given** mẫu hex màu, **When** chọn Thử ngay, **Then** tester có đúng pattern/flags và văn bản mẫu của mục đó; `#12abEF` khớp và `#12xzEF` không khớp. Nếu tester đang có nháp thì cho giữ nháp hoặc thay bằng mẫu trước khi mất nội dung.
3. **US5/AC3 — FR-10-R02**: **Given** mẫu ngày DD/MM/YYYY chỉ kiểm tra cấu trúc, **When** đọc giới hạn và thử31/02/2026, **Then** nội dung giải thích rõ việc khớp không chứng minh ngày lịch tồn tại, không gắn nhãn “ngày hợp lệ”.

---

### User Story 6 - Thử regex và đọc kết quả an toàn (Priority: P1)

Khách thử biểu thức trên văn bản cục bộ, đọc đúng số lần khớp/vị trí/nhóm và có thể dừng biểu thức chạy lâu để tiếp tục thao tác.

**Why this priority**: Đây là giá trị cốt lõi FR-11 và giới hạn an toàn khi chạy đầu vào của người dùng.
**Independent Test**: Mở tester trực tiếp, thử `(ab)`/g/“ab ab”, bỏ g, biểu thức lỗi, không khớp, match rỗng và biểu thức chạy lâu; kiểm tra tiếp tục dùng sau hủy.

**Acceptance Scenarios**:

1. **US6/AC1 — FR-11-X01/X02**: **Given** pattern `(ab)`, flags `g`, text `ab ab`, **When** chạy, **Then** thấy2 kết quả [0,2), [3,5), mỗi kết quả có group1=`ab`; bỏ g trả tối đa1 kết quả đầu tiên.
2. **US6/AC2 — FR-11-X02/X03**: **Given** pattern hoặc flags sai, **When** chạy, **Then** báo lỗi ở trường tương ứng, giữ text/pattern/flags và xóa kết quả cũ; biểu thức đúng nhưng không khớp có trạng thái riêng với số0.
3. **US6/AC3 — FR-11-X02/X04**: **Given** pattern `(?:)`, flags `g`, text `ab`, **When** chạy, **Then** kết thúc với3 match rỗng [0,0), [1,1), [2,2), không lặp vô hạn; group tùy chọn không khớp được phân biệt với chuỗi rỗng.
4. **US6/AC4 — FR-11-X04**: **Given** biểu thức không kết thúc trong ngân sách1 giây hoặc khách chọn Dừng, **When** hết hạn/hủy, **Then** kết quả đang chạy bị hủy, thông báo rõ, đầu vào giữ nguyên, giao diện vẫn thao tác được và có thể chạy biểu thức khác. Khi quá hạn, trạng thái hủy phải hiện trong2 giây từ lúc bắt đầu chạy ở môi trường nghiệm thu.
5. **US6/AC5 — FR-11-X03/X04**: **Given** lần chạy A chưa xong, **When** sửa đầu vào/chạy B hoặc rời trang, **Then** kết quả A không xuất hiện như kết quả của B; kết quả hiển thị luôn thuộc đúng bộ đầu vào đang được xác nhận chạy.
6. **US6/AC6 — FR-COM-01**: **Given** trang tester và các tài nguyên xử lý cần thiết đã tải, **When** nhập/chạy pattern và text rồi mất/kết nối lại mạng, **Then** xử lý vẫn cục bộ; không có nội dung/pattern/text trong yêu cầu mạng, URL hoặc log. Không hứa lần chạy đầu offline khi tài nguyên xử lý chưa tải hoặc không còn trên thiết bị.

### Edge Cases

- Mục chưa phát triển là thao tác mở popup, không giả làm liên kết; click, Enter và Space cùng giữ nguyên trang. URL chưa có trang vẫn theo404 hiện tại khi người dùng nhập trực tiếp.
- FR-01 đã có phần Trang chủ, nhưng đăng ký/đăng nhập vẫn ngoài phạm vi. Nhãn chưa phát triển và nhãn yêu cầu đăng nhập là hai ý nghĩa khác nhau; Ghi chú/Nhắc nhở chưa phát triển phải mở popup trước, không mở luồng đăng nhập chưa có.
- Menu dài phải cuộn được độc lập để tới mục17; thu gọn không làm mất tên truy cập, nhóm hoặc trạng thái. Popup không thay mục đang được đánh dấu.
- ID SVG có tên trùng, ID không hợp lệ, nguồn bị xóa giữa lúc chọn và lúc mở, thiếu preview, lỗi đọc và hết dung lượng đều không được thay bằng SVG khác hoặc coi như đã lưu.
- Thư viện chỉ đọc đầy đủ SVG được chọn sau hành động Chỉnh sửa; mở thư viện/tìm kiếm vẫn không đọc hàng loạt SVG gốc.
- Tài liệu SVG không có phần tử chỉnh được vẫn có preview an toàn/tải xuống và giải thích; không sửa text, filter, gradient, cấu trúc nhóm hoặc nội dung symbol/use như một trình vẽ đầy đủ.
- Chiều rộng/cao/độ dày nét sai phải báo gần trường, giữ giá trị hợp lệ trước đó trong tài liệu; không xuất kích thước0, âm hoặc giá trị không hữu hạn. Nét0 được phép. Thay kích thước không làm mất viewBox/tỷ lệ nội dung ngoài thay đổi được yêu cầu.
- Tên phần tử, tên tệp và văn bản giống HTML/SVG được hiển thị như dữ liệu. Kết quả regex và mã mẫu không thực thi như nội dung người dùng.
- Copy bị từ chối/không khả dụng phải có lựa chọn thủ công. Tải/copy không được báo thành công trước khi thao tác có kết quả; không tuyên bố kiểm chứng được việc người dùng đã lưu tệp xuống đĩa.
- Flags lặp, flags không được hỗ trợ, tổ hợp flags không hợp lệ, capture group đặt tên, ký tự Unicode và match rỗng phải có kết quả/lỗi rõ. Vị trí dùng đơn vị ký tự của cú pháp JavaScript (UTF-16), bắt đầu từ0, cuối không bao gồm.
- Nháp editor/tester không được hứa tự khôi phục sau reload. Cảnh báo rời trang tuân theo khả năng trình duyệt; nguồn SVG đã lưu vẫn mở lại được bằng ID.

## Requirements *(mandatory)*

### Functional Requirements

#### Phạm vi17 mục, nhóm và trạng thái — FR-01

17 là số nhóm yêu cầu FR-01–FR-17, không tách Bấm giờ/Báo thức thành2 mục. Bảng dưới là trạng thái đích **sau khi triển khai feature này**, không phải tình trạng mã tại thời điểm viết spec. Các URL là địa chỉ người dùng có thể đánh dấu cho trang hoạt động; không chứa nội dung SVG hoặc dữ liệu tester.

| Nhóm | FR | Tên mục | Trạng thái đích | URL hoạt động |
|---|---|---|---|---|
| Thiết kế | FR-06 | Thư viện SVG | Đã có, bổ sung Chỉnh sửa | `/tools/svg-library` |
| Thiết kế | FR-07 | Chỉnh SVG đơn giản | Phát triển đợt này | `/tools/svg-editor` |
| Thiết kế | FR-08 | Mẫu HTML/CSS | Phát triển đợt này | `/tools/html-css-samples` |
| Lập trình | FR-09 | Ký tự HTML | Phát triển đợt này | `/tools/html-entities` |
| Lập trình | FR-10 | Thư viện regex | Phát triển đợt này | `/tools/regex-library` |
| Lập trình | FR-11 | Regex tester | Phát triển đợt này | `/tools/regex-tester` |
| Lập trình | FR-13 | Ảnh sang Base64 | Chưa phát triển, popup | — |
| Lập trình | FR-14 | Sinh địa chỉ mẫu | Chưa phát triển, popup | — |
| Lập trình | FR-15 | Máy tính | Chưa phát triển, popup | — |
| Thời gian | FR-04 | Bấm giờ và báo thức | Chưa phát triển, popup | — |
| Thời gian | FR-12 | Tra epoch | Chưa phát triển, popup | — |
| Thời gian | FR-16 | Tính ngày | Chưa phát triển, popup | — |
| Cá nhân | FR-01 | Trang chủ | Đã có phần công khai; tài khoản ngoài scope | `/` |
| Cá nhân | FR-02 | Nhắc nhở | Chưa phát triển, popup; yêu cầu đăng nhập khi có | — |
| Cá nhân | FR-03 | Ghi chú | Chưa phát triển, popup; yêu cầu đăng nhập khi có | — |
| Cá nhân | FR-05 | BMI | Chưa phát triển, popup | — |
| Cá nhân | FR-17 | Thông tin hàng ngày qua Telegram | Chưa phát triển, popup | — |

- **FR-01-N01**: Sidebar PHẢI có đúng17 mục trên,4 nhóm theo thứ tự Thiết kế/Lập trình/Thời gian/Cá nhân và thứ tự mục trong bảng, không thêm công cụ ngoài SRS.
- **FR-01-N02**: Danh mục/sidebar/trang chủ/tìm kiếm PHẢI nhất quán về ID, tên, mô tả một dòng, từ khóa, nhóm, quyền truy cập và trạng thái khả dụng. Sidebar hiển thị cả17 mục; trang chủ/tìm kiếm chỉ liệt kê7 mục có trang hoạt động ở trạng thái đích. Giữ tìm tên/từ khóa không phân biệt hoa thường/dấu như FR-01 hiện có; không tạo liên kết giả cho mục chưa phát triển.
- **FR-01-N03**: Mỗi mục đang hoạt động PHẢI mở được bằng click chuột và bằng bàn phím (Tab tới mục, Enter để mở), cùng đến URL trực tiếp ổn định; reload giữ đúng công cụ và trạng thái đang chọn. Cả hai cách phải hoạt động khi sidebar mở rộng hoặc thu gọn. Các trang FR-07–FR-11 dùng công khai, không yêu cầu tài khoản.
- **FR-01-N04**: Mục chưa phát triển PHẢI hiện nhãn trạng thái và cho kích hoạt popup nêu tên chức năng/chưa phát triển; không đổi URL, lịch sử điều hướng, trang đang mở, dữ liệu nháp hoặc mục đang chọn. Popup có nút Đóng và Escape, quản lý focus; không có tác dụng lưu/gửi dữ liệu.
- **FR-01-N05**: Sidebar mở/thu gọn, nhóm, popup và mọi thao tác chính PHẢI dùng được bằng bàn phím, có tên truy cập/focus nhìn thấy; nhóm vẫn nhận biết được khi thu gọn. 360px không tràn ngang toàn trang; sidebar dài có thể cuộn tới mục cuối.
- **FR-01-N06**: Trạng thái khả dụng PHẢI phản ánh trang thực sự đã phát triển. Chưa phát triển không được quảng bá là trang đăng nhập/route hoạt động. Trang chủ vẫn hoạt động; không tuyên bố phần tài khoản FR-01 đã hoàn thành.
- **FR-01-N07**: Ô tìm chức năng PHẢI nằm bên phải header chung và có trên mọi trang; tìm tên/từ khóa không phân biệt hoa thường/dấu, chỉ trả mục hoạt động từ cùng danh mục. Gõ không điều hướng hoặc mất nháp; click chuột hoặc chọn bằng bàn phím mới mở kết quả, vẫn áp dụng cảnh báo rời trang nếu có nháp. Có nhãn, trạng thái không khớp, xóa tìm kiếm và focus rõ; không lưu query vào URL/log. Ở360px có thể xuống hàng trong header nhưng vẫn căn phải, không ẩn thành thao tác chỉ có icon và không tràn ngang. Không đặt thêm ô tìm chức năng riêng trong nội dung Trang chủ; các ô lọc cục bộ của công cụ vẫn độc lập.

#### Kết nối thư viện/editor — FR-06, FR-07

- **FR-06-E01**: Mỗi card SVG PHẢI có nút Chỉnh sửa bên dưới preview/thông tin, tên truy cập gồm tên tệp, hành động nhận diện bằng ID. Giữ nút Bỏ mục và hành vi lọc/khôi phục hiện có.
- **FR-06-E02**: Chọn Chỉnh sửa PHẢI mở `/tools/svg-editor?item=<ID>` với SVG nguồn chính xác làm tài liệu ban đầu. URL chỉ mang định danh nguồn; reload đọc lại bản nguồn cục bộ tương ứng. Thiếu nguồn/lỗi đọc phải có thông báo và hướng khắc phục, không chọn ngẫu nhiên tài liệu khác.
- **FR-06-E03**: Lưu bản chỉnh PHẢI tạo mục mới theo quy tắc nhập/lưu cục bộ hiện có: ID mới, original/preview đầy đủ, giữ các tên trùng, thành công chỉ sau xác nhận lưu. Không đổi/xóa bản nguồn hoặc đọc đầy đủ các SVG khác để mở editor.
- **FR-07-E01**: Editor PHẢI cho mở từ thư viện hoặc chọn SVG trên thiết bị; URL không nguồn có trạng thái chưa mở tài liệu và cách chọn tệp. Không tự chọn SVG đầu tiên trong thư viện.
- **FR-07-E02**: Chỉ SVG tĩnh an toàn thuộc phạm vi hỗ trợ mới được preview/chỉnh/xuất/lưu. Phạm vi mở bản đầu kế thừa SVG tĩnh v1 đã chốt cho thư viện: có thể giữ các cấu trúc an toàn nhưng không chỉnh được; phân biệt không hợp lệ/không an toàn/chưa hỗ trợ. Từ chối script, sự kiện, tài nguyên ngoài và tham chiếu không an toàn trước preview/lưu; không tự sửa SVG để ép được chấp nhận.
- **FR-07-E03**: Người dùng PHẢI chọn được phần tử path/rect/circle/ellipse/line/polyline/polygon trực tiếp trong tài liệu qua danh sách có nhãn, chỉnh fill/stroke màu đơn hoặc none và độ dày nét không âm. Chỉ thuộc tính được chủ động chỉnh thay đổi ý nghĩa; giữ thứ tự, quan hệ tham chiếu, gradient, transform, thuộc tính/kiểu còn lại. Các phần tử/cách tô chưa chỉnh được có giải thích, không chỉnh gián tiếp nội dung symbol/use hoặc áp dụng thay đổi sang phần tử khác.
- **FR-07-E04**: Cho đổi chiều rộng/cao toàn ảnh bằng số dương, có tùy chọn khóa tỷ lệ bật ban đầu; khi khóa, đổi một chiều tính chiều kia theo tỷ lệ hiện tại. Nếu tài liệu chỉ có viewBox hợp lệ, dùng kích thước từ viewBox cho thao tác này; kích thước thiếu/không suy được phải yêu cầu người dùng nhập trước khi đổi, không làm mất tài liệu.
- **FR-07-E05**: Có preview sau thay đổi hợp lệ và hoàn tác lần lượt mọi thay đổi thuộc tính/kích thước của tài liệu đang mở, tới trạng thái ban đầu; khi không có lịch sử thì không cho hoàn tác. Không yêu cầu redo ở bản này.
- **FR-07-E06**: Có tải SVG kết quả và Lưu thành mục mới cục bộ; đầu ra phải qua kiểm tra an toàn và mở lại cho cùng kết quả hiển thị, giữ nguyên ý nghĩa thuộc tính chưa chỉnh. Bản gốc nguồn giữ nguyên bytes, kể cả khi xuất/lưu nhiều lần.
- **FR-07-E07**: Lỗi lưu phải giữ bản đang chỉnh và lựa chọn hiện tại, báo chưa lưu và cho thử lại; khóa thao tác lưu trùng khi lần lưu trước đang chờ xác nhận. Không tự đồng bộ tài khoản.
- **FR-07-E08**: Lỗi mở/nhập/xuất hoặc giá trị sai phải gắn đúng trường/vùng, không xóa bản đang chỉnh; nguồn không có và lỗi không đọc được là hai trạng thái khác nhau. Retry đọc không tự tạo nguồn trống thay thế.
- **FR-07-E09**: Khi rời tài liệu có chỉnh sửa chưa xuất/lưu, cho phép ở lại hoặc tiếp tục rời theo khả năng trình duyệt; việc mở popup cho mục chưa phát triển không được làm mất nháp. Không hứa lưu nháp tự động qua reload.

#### Mẫu HTML/CSS — FR-08

- **FR-08-T01**: Danh mục đầu PHẢI có Button(primary/outline/disabled), Input(mặc định/lỗi/disabled), Table(cơ bản/tiêu đề colspan2/ô dữ liệu rowspan2); đây là mẫu dựng sẵn, không phải trình thiết kế bảng tự do.
- **FR-08-T02**: Mỗi biến thể có preview và hai vùng mã HTML/CSS riêng; mã HTML/CSS thuần đặt trong trang trống phải tái hiện đúng cấu trúc/kiểu preview. Selector giới hạn trong lớp của mẫu, không tác động nội dung bên ngoài mẫu.
- **FR-08-T03**: Có sao chép HTML và CSS riêng, phản hồi đúng kết quả và cách chọn mã bằng tay khi clipboard không dùng được. Mã/bảng dài cuộn trong vùng riêng ở360px.

#### Ký tự HTML — FR-09

- **FR-09-H01**: Mỗi mục có hình ký tự hoặc nhãn ký tự vô hình, tên/mô tả, entity có tên nếu có, mã số thập phân; không hiển thị ký tự vô hình như ô không có thông tin.
- **FR-09-H02**: Tìm theo ký tự, tên/mô tả hoặc mã số/entity dưới dạng văn bản; tên không phân biệt hoa thường, có trạng thái không khớp và xóa bộ lọc. Bộ ban đầu gồm ít nhất nbsp, amp, lt, gt, quot, apos, copy, reg, trade, euro, hellip, ndash, mdash, bull, times, divide; không tuyên bố bao phủ toàn bộ Unicode.
- **FR-09-H03**: Copy entity có tên/mã số phải trả đúng chuỗi nguồn, không giải mã thành ký tự; các kết quả này có thao tác riêng, xử lý copy lỗi như FR-COM-02.

#### Thư viện regex — FR-10

- **FR-10-R01**: Bốn mẫu đầu là hex màu, IPv4, chuỗi số, định dạng ngày. Mỗi mẫu có ID ổn định, mục đích, pattern/flags, ví dụ khớp/không khớp, giới hạn, Copy và Thử ngay.
- **FR-10-R02**: Hex hỗ trợ `#` +3 hoặc6 chữ số hex; IPv4 gồm4 số0–255 phân cách chấm, không có số0 đứng đầu số nhiều chữ số; chuỗi số chỉ gồm ít nhất1 chữ số0–9 không dấu/thập phân; ngày kiểm tra cấu trúc DD/MM/YYYY với ngày01–31/tháng01–12/năm4 chữ số, nêu rõ không kiểm chứng ngày lịch/năm nhuận. Mẫu mặc định khớp toàn chuỗi, không có flags; ví dụ đúng/sai phải phản ánh giới hạn này.
- **FR-10-R03**: Thử ngay phải mở tester với nguyên pattern/flags/văn bản ví dụ đúng của mẫu, không tự thêm delimiter/flags. Nếu có nháp tester trong phiên, cho chọn giữ nháp hoặc thay trước khi ghi đè; có thể copy pattern riêng.

#### Regex tester — FR-11

- **FR-11-X01**: Có ba trường riêng pattern, flags và văn bản; dùng cú pháp JavaScript, pattern nhập không cần dấu `/` bao ngoài. Có Chạy và Dừng, nhận dữ liệu từ Thử ngay; URL không mang văn bản người dùng nhập.
- **FR-11-X02**: Hiển thị số kết quả, chuỗi match, vị trí bắt đầu/kết thúc0-based/cuối không bao gồm, capture groups đánh số/đặt tên khi có. Group không tham gia hiển thị không khớp, phân biệt chuỗi rỗng. Không có g trả tối đa1 match, có g trả mọi match theo flags; match rỗng không gây vòng lặp.
- **FR-11-X03**: Lỗi pattern và lỗi flags gắn trường tương ứng, giữ mọi đầu vào; không khớp là kết quả0 riêng với lỗi. Đổi đầu vào đánh dấu kết quả cũ không còn hiện hành hoặc xóa chúng, không gắn kết quả cũ vào dữ liệu mới.
- **FR-11-X04**: Chạy regex phải có khả năng hủy mà không làm khóa giao diện. Ngân sách thực thi mặc định1 giây; hết hạn hủy và thông báo, giữ đầu vào, cho chạy lại biểu thức khác. Dừng/chạy mới/rời trang không để kết quả cũ ghi đè; không trả kết quả một phần như đầy đủ khi bị hủy.

#### Quy tắc chung trong phạm vi

- **FR-COM-01 (FR-06–FR-11)**: Nội dung SVG, regex, văn bản và nháp được xử lý trên thiết bị, không gửi mạng/log/telemetry; mở công cụ công khai không gọi luồng tài khoản. Sau khi trang/các dữ liệu mẫu cần thiết đã tải, thao tác cục bộ không đòi kết nối; không yêu cầu tải lần đầu khi offline.
- **FR-COM-02 (FR-08–FR-10)**: Copy có phản hồi thành công/lỗi trung thực, giữ nội dung và cung cấp cách chọn chuỗi/mã thủ công bằng bàn phím khi không thể copy tự động.
- **FR-COM-03 (FR-01, FR-06–FR-11)**: Tất cả trang có tiêu đề/nhãn/thông báo lỗi rõ; hỗ trợ bàn phím/focus và360px. Trạng thái không chỉ thể hiện bằng màu; vùng mã, bảng, kết quả dài cuộn riêng.

### Key Entities *(include if feature involves data)*

- **Mục chức năng**: ID gắn FR, tên/mô tả/từ khóa, nhóm, quyền truy cập, trạng thái đã/chưa phát triển, địa chỉ nếu có; dùng nhất quán ở sidebar/home/search.
- **Mục SVG nguồn**: ID riêng, tên, nội dung gốc và preview cục bộ; ID là căn cứ chọn nguồn, tên không duy nhất.
- **Tài liệu chỉnh SVG**: liên kết nguồn nếu có, bản gốc bất biến, bản làm việc, phần tử đang chọn, kích thước/tỷ lệ, lịch sử hoàn tác, trạng thái thay đổi/lưu lỗi. Bản lưu mới là mục độc lập.
- **Mẫu giao diện**: ID, nhóm Button/Input/Table, biến thể, nội dung preview, mã HTML và CSS tương ứng.
- **Ký tự HTML**: ký tự/mô tả hiển thị, tên, entity có tên tùy chọn, mã số thập phân và từ khóa tra cứu.
- **Mẫu regex**: ID, mục đích, pattern, flags, ví dụ đúng/sai, giới hạn; nguồn cho Thử ngay.
- **Lần thử regex**: pattern/flags/text của lần chạy, trạng thái đang chạy/thành công/không khớp/lỗi/hủy/quá hạn, danh sách match/capture/vị trí; chỉ kết quả của lần chạy hiện hành được hiển thị.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001 — FR-01**: Đúng17 mục/4 nhóm, không trùng; kiểm tra cả10 mục chưa phát triển bằng click chuột và bàn phím đều mở popup, giữ URL/nháp/trang/mục đang chọn và trả focus sau đóng. Cả7 mục hoạt động mở đúng URL/reload bằng cả click chuột và Tab/Enter, ở sidebar mở rộng và thu gọn. Từ cả7 trang hoạt động, ô tìm kiếm bên phải header tìm/mở đúng mục và xử lý không khớp/xóa; kiểm tra ở desktop và360px, gõ không làm rời trang.
- **SC-002 — FR-06/FR-07**: Với2 SVG cùng tên khác nội dung, cả2 lần Chỉnh sửa mở đúng nguồn; đổi1 path/hoàn tác/xuất/mở lại/lưu mới đều đạt, nguồn giữ nguyên100% bytes; lỗi lưu không sinh mục thiếu dữ liệu.
- **SC-003 — FR-07**: Bộ kiểm tra an toàn bao gồm script, sự kiện, tham chiếu ngoài, SVG hỏng và cấu trúc chưa hỗ trợ bị từ chối trước preview/lưu; chỉnh thuộc tính khác giữ gradient/transform/phần tử không chỉnh100% theo đối chiếu ý nghĩa trước/sau.
- **SC-004 — FR-08/FR-09**: Cả9 biến thể UI (3 Button,3 Input,3 Table) có mã xuất tái hiện preview; nbsp copy đúng6 ký tự; tìm theo tên/ký tự/mã và copy lỗi có fallback đều đạt.
- **SC-005 — FR-10/FR-11**: Cả4 mẫu Thử ngay chuyển đúng pattern/flags/text; tester trả đúng2 khoảng/group của `(ab)` và3 match rỗng của `(?:)` trên bộ nghiệm thu, không treo; lỗi pattern/flags giữ đầu vào.
- **SC-006 — FR-11**: Biểu thức vượt ngân sách1 giây bị hủy và có trạng thái quá hạn trong2 giây từ Chạy ở môi trường nghiệm thu; người dùng tiếp tục tương tác và chạy biểu thức hợp lệ tiếp theo. Không xuất hiện kết quả của lần đã hủy trên lần mới.
- **SC-007 — FR-01, FR-06–FR-11**: Hoàn thành mọi thao tác chính trong các US bằng bàn phím, focus nhìn thấy, popup không thoát focus, không tràn ngang body ở360px; mã/bảng dài cuộn riêng. Kiểm tra thủ công chọn tệp, sao chép và tải tệp bổ sung cho kiểm tra tự động.
- **SC-008 — FR-06–FR-11**: Không có nội dung người dùng trong network/URL/log qua các luồng nghiệm thu; lưới thư viện vẫn không đọc SVG gốc khi mở/lọc, chỉ đọc nguồn được chọn khi Chỉnh sửa; bộ500 mục hiện có vẫn tìm/khôi phục đúng và không bị mất sau lưu bản mới.

## Assumptions

- Một feature duy nhất gồm sidebar và FR-07–FR-11; bước specify chỉ tạo/cập nhật tài liệu, không triển khai UI hoặc tự sinh plan/tasks. Không thêm tài khoản, cloud, API, Telegram, công cụ thuộc FR-02–FR-05/FR-12–FR-17 hoặc chỉnh raw SVG/tạo hình tự do.
- “17 chức năng” được hiểu theo17 FR của SRS. Trang chủ đại diện FR-01 trong sidebar, đặt trong nhóm Cá nhân; đăng ký/đăng nhập/đăng xuất không trở thành mục chức năng mới hay phần triển khai của feature này. Bấm giờ/Báo thức vẫn một mục.
- Yêu cầu hiển thị chức năng chưa phát triển áp dụng cho sidebar. Trang chủ/tìm kiếm tiếp tục ưu tiên các trang hoạt động; cùng danh mục nhưng lọc theo trạng thái, không tự mở rộng thành trang giới thiệu công cụ chưa có.
- Phạm vi SVG mở kế thừa profile tĩnh v1 đã được duyệt; phạm vi chỉnh là các hình học nêu trong FR-07-E03. Kích thước nhập mới dùng px; tài liệu có đơn vị/tỷ lệ đặc biệt chưa chỉnh được phải giải thích và giữ nguyên, không tự đổi đơn vị gây mất thuộc tính.
- Nháp chỉ trong phiên sử dụng. Reload editor có nguồn mở lại bản nguồn, không phục hồi bản chỉnh chưa lưu. URL có ID cục bộ chỉ dùng trên cùng trình duyệt/origin còn dữ liệu; chuyển sang máy khác có thể báo không có nguồn.
- “Lưu thành mục mới” là lưu cục bộ theo FR-06 hiện có; không sửa mục nguồn. Tên mặc định dựa tên nguồn kèm hậu tố bản chỉnh; không bắt buộc duy nhất vì ID mới phân biệt các mục.
- Ngân sách regex1 giây là mặc định cho bản đầu. Plan phải xác định môi trường nghiệm thu và bộ đầu vào quá hạn tái lập được; kiểm tra không khóa giao diện, match rỗng và kết quả cũ là bắt buộc.
- Corpus ký tự ban đầu là tập hữu hạn được công bố trong FR-09-H02; bốn mẫu regex theo giới hạn FR-10-R02 và chín biến thể UI là phạm vi nghiệm thu cố định ban đầu. Không có tìm kiếm nội dung SVG hay trình soạn mẫu UI trong đợt này.
- Phụ thuộc vào thư viện SVG cục bộ feature002, layout chung và danh mục công khai hiện có. Các gate manual/performance còn mở của002 vẫn cần theo dõi riêng; spec này không chứng nhận chúng đã đạt và không thay đổi điều kiện500 SVG theo SRS.
- Quy tắc cũ “chỉ có liên kết cho trang hoạt động” được giữ cho liên kết điều hướng; mục chưa có được phép xuất hiện như hành động mở popup theo yêu cầu mới. SRS/nguyên tắc/sidebar hướng dẫn được đồng bộ; không thay hiến chương vì không tạo URL giả cho công cụ chưa có.
- Mâu thuẫn email/username và web notification/FCM ngoài phạm vi; không tự chọn phương án hoặc kích hoạt đăng nhập khi chọn placeholder Ghi chú/Nhắc nhở.
