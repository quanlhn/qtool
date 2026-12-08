# Feature Specification: Danh mục công khai và Thư viện SVG cục bộ

**Feature Branch**: `main` (nhánh hiện tại; không tạo hoặc chuyển nhánh)
**Feature Directory**: `specs/002-local-svg-library`
**Created**: 2026-12-08
**Status**: Clarified — đã đồng bộ quyết định về profile SVG và MVP, chưa triển khai
**Input**: Đọc docs/SRS-Personal-Toolbox.md. Xây phần công khai FR-01 và luồng cục bộ FR-06: khách mở Thư viện SVG từ trang chủ, kéo thả nhiều tệp, thấy kết quả từng tệp, lọc theo tên và mở lại bộ cũ sau reload; bảo toàn tệp trùng tên; nghiệm thu 500 icon và tệp lỗi. Tài khoản, đồng bộ cloud và chỉnh SVG thuộc spec sau.

## Clarifications

### Session 2026-12-08

- Q: DOMPurify mặc định loại use trong khi profile yêu cầu hỗ trợ; xử lý mâu thuẫn với lệnh cấm ADD_TAGS thế nào? → A: Chọn A — cho phép riêng use sau kiểm tra fragment nội bộ tồn tại và chu trình; chỉ thêm use vào sanitizer, giữ nguyên các cổng an toàn, so sánh cây và original bytes.

- Q: Bản đầu nên nhận những loại SVG nào? → A: Chọn A — giữ profile SVG tĩnh v1 đã thiết kế; cấu trúc an toàn ngoài profile, như CSS transform hoặc PNG nhúng, báo “chưa hỗ trợ”, phân biệt với tệp không an toàn. Không tự sửa tệp để nhận vào.
- Q: Mốc MVP đầu tiên cần hoàn thành những luồng nào? → A: Chọn B — MVP gồm cả US1 và US2: nhập, preview, lưu/lọc cục bộ, khôi phục bộ sau reload và kiểm chứng hiệu năng 500 icon đúng điều kiện SRS. Chỉ xong phần nhập US1 chưa được coi là hoàn thành MVP.

## User Scenarios & Testing *(mandatory)*

Các mã USn/ACm dùng để truy vết nghiệm thu. Nguồn nghiệp vụ: [SRS](../../docs/SRS-Personal-Toolbox.md), phần FR-01 công khai, FR-06 cục bộ và yêu cầu chất lượng mục 5. Ràng buộc: [hiến chương](../../.specify/memory/constitution.md) và [nguyên tắc lập trình](../../docs/CODING-PRINCIPLES.md).

### User Story 1 - Nhập nhiều SVG và biết kết quả từng tệp (Priority: P1)

Khách mở Thư viện SVG và nhập bộ icon trên máy bằng kéo thả hoặc chọn tệp. Mỗi icon hợp lệ được giữ riêng; một tệp lỗi không làm mất kết quả hợp lệ của các tệp khác.

**Why this priority**: Phải có bộ icon được lưu tin cậy trước khi tìm lại.
**Independent Test**: Mở trực tiếp Thư viện SVG với bộ cục bộ trống, nhập 500 SVG hợp lệ và một tệp hỏng; đối chiếu số mục, tên, ảnh và kết quả từng tệp.

Phần nhập có thể được kiểm tra riêng trong khi triển khai. Nghiệm thu toàn bộ US1, gồm lọc offline ở AC7, thuộc mốc MVP kết hợp US1+US2; không công bố MVP ở checkpoint chỉ nhập tệp.

**Acceptance Scenarios**:

1. **US1/AC1 — FR-06**: **Given** khách mở `/tools/svg-library` và chưa có dữ liệu, **When** trang sẵn sàng, **Then** thấy trạng thái bộ trống, vùng thả tệp và nút Chọn tệp SVG dùng được bằng bàn phím; không cần đăng nhập.
2. **US1/AC2 — FR-06**: **Given** 500 SVG tĩnh an toàn trong profile v1 được hỗ trợ, trong đó có hai tệp cùng tên `arrow.svg` nhưng nội dung khác nhau, và một tệp `broken.svg` sai cấu trúc, **When** thả cả 501 tệp vào bộ trống, **Then** có tiến độ theo số tệp đã xử lý trên tổng số, từng tệp có kết quả, tổng kết đúng 500 thành công/1 lỗi, lưới có đúng 500 mục; lỗi chỉ rõ `broken.svg`, hai `arrow.svg` có danh tính riêng và ảnh tương ứng.
3. **US1/AC3 — FR-06, hiến chương IV**: **Given** cùng bộ tệp, **When** dùng Tab/Enter để mở nút Chọn tệp SVG và chọn nhiều tệp, **Then** kết quả giống US1/AC2; các thao tác chính không phụ thuộc kéo thả hoặc màu sắc trạng thái.
4. **US1/AC4 — FR-06, hiến chương an toàn SVG**: **Given** lô gồm SVG tĩnh an toàn trong profile v1, SVG chứa script, trình xử lý sự kiện hoặc tài nguyên bên ngoài, tệp không phải SVG, tệp rỗng và SVG tĩnh ngoài profile, **When** nhập, **Then** chỉ tệp an toàn trong profile được lưu/preview; mỗi tệp bị từ chối có tên và lý do phân biệt “tệp không hợp lệ”, “SVG không an toàn” và “SVG chưa được hỗ trợ”. SVG chỉ dùng CSS transform hoặc PNG nhúng, không có nội dung nguy hiểm khác, báo “chưa hỗ trợ”; SVG dùng thuộc tính transform hoặc gradient nội bộ được hỗ trợ vẫn nhập được. Không thực thi nội dung, không tải tài nguyên ngoài, không sửa tệp để ép vào profile và vẫn xử lý các tệp được hỗ trợ khác trong lô.
5. **US1/AC5 — FR-06**: **Given** một lô nhập gặp hết dung lượng giữa chừng, **When** việc lưu một số mục thất bại, **Then** phân biệt lỗi lưu với lỗi nội dung tệp, chỉ rõ tệp nào chưa lưu, chỉ đếm mục đã lưu được xác nhận là thành công; các mục thành công vẫn có sau reload.
6. **US1/AC6 — FR-06**: **Given** một lô còn đang xử lý, **When** reload hoặc đóng rồi mở lại trang, **Then** các mục đã xác nhận lưu vẫn còn, các tệp chưa lưu không được hiện như đã lưu; bộ đã có trước lô nhập không bị mất.
7. **US1/AC7 — FR-06, hiến chương II**: **Given** website đã tải xong và khách mất kết nối mạng, **When** chọn/thả SVG, **Then** vẫn nhập, preview, lọc và lưu cục bộ được; khi có mạng trở lại không tự gửi bộ đi. Quan sát network khi có mạng cũng không thấy tên/nội dung tệp hoặc từ khóa lọc được truyền ra ngoài.

---

### User Story 2 - Tìm lại icon cũ ngay sau reload (Priority: P1)

Khách quay lại cùng trình duyệt, mở bộ cũ và lọc tên trước khi cuộn hết bộ. Các icon trùng tên vẫn tồn tại độc lập.

**Why this priority**: Tìm lại bộ đã nhập là kết quả chính của đợt phát triển này.
**Independent Test**: Chuẩn bị bộ đã lưu 500 icon như US1/AC2, mở lại trang rồi tìm hai icon trùng tên mà không cuộn xuống cuối.

Hoàn thành US2 cùng các nghiệm thu US1 và phép đo SC-003/SC-004 là cổng đóng MVP. Nếu thiếu bằng chứng hiệu năng đúng môi trường SRS, mốc MVP vẫn chưa hoàn tất; không lấy kết quả checkpoint nhập thay thế.

**Acceptance Scenarios**:

1. **US2/AC1 — FR-06**: **Given** 500 mục đã lưu thành công, **When** reload `/tools/svg-library` hoặc đóng rồi mở lại URL trong cùng trình duyệt và dữ liệu cục bộ còn, **Then** khôi phục đúng bộ, tên bộ, số mục, ID, tên gốc, kích thước và ảnh xem trước; không yêu cầu chọn lại tệp.
2. **US2/AC2 — FR-06**: **Given** bộ đã khôi phục và chưa cuộn xuống cuối, **When** lọc `ARROW`, **Then** tìm được cả hai mục `arrow.svg` bất kể vị trí trong bộ; tìm theo một phần tên, không phân biệt hoa thường; xóa truy vấn trả đủ 500 mục.
3. **US2/AC3 — FR-06**: **Given** bộ đã lưu, **When** lọc chuỗi không có trong tên, **Then** thấy trạng thái không khớp và cách xóa bộ lọc; việc lọc không xóa mục. Truy vấn có ký tự như `[` được hiểu là văn bản thường.
4. **US2/AC4 — FR-06, SRS mục 5**: **Given** điều kiện đo ở SC-003/SC-004, **When** mở lại bộ và lọc, **Then** lưới đầu và tìm tên đáp ứng thời gian mục tiêu; không đọc toàn bộ nội dung SVG gốc của 500 mục chỉ để mở trang hoặc tìm tên.
5. **US2/AC5 — FR-06**: **Given** việc đọc bộ cục bộ bị lỗi, **When** mở trang, **Then** báo không đọc được dữ liệu và cho thử lại, không coi lỗi đọc là bộ trống và không ghi đè bộ cũ; khi thử lại thành công, hiển thị lại dữ liệu đã lưu.

---

### User Story 3 - Tìm Thư viện SVG từ trang chủ (Priority: P2)

Khách tìm công cụ bằng tên hoặc từ khóa từ cùng danh mục công khai, rồi mở đúng trang bằng liên kết trực tiếp.

**Why this priority**: Giúp khách khám phá công cụ và đánh dấu URL để dùng lại.
**Independent Test**: Từ trang chủ, tìm bằng tên không dấu và từ khóa, mở kết quả rồi tải lại URL đích; không cần nhập SVG để kiểm tra luồng này.

**Acceptance Scenarios**:

1. **US3/AC1 — FR-01**: **Given** khách mở trang chủ, **When** xem danh mục, **Then** thấy Thư viện SVG thuộc nhóm Thiết kế, có tên, mô tả một dòng, quyền truy cập công khai và liên kết đến `/tools/svg-library`.
2. **US3/AC2 — FR-01**: **Given** mục Thư viện SVG có từ khóa `svg`, `icon`, `biểu tượng`, **When** tìm `THU VIEN SVG`, `icon` hoặc `BIEU TUONG`, **Then** đều tìm được cùng một mục, tên/mô tả/nhóm/quyền/URL nhất quán với danh mục trang chủ.
3. **US3/AC3 — FR-01**: **Given** truy vấn không khớp công cụ nào, **When** xem kết quả, **Then** thấy trạng thái rỗng và nút xóa bộ lọc; xóa bộ lọc hoặc để truy vấn trống trả lại danh mục.
4. **US3/AC4 — FR-01, FR-06**: **Given** khách mở Thư viện SVG từ kết quả tìm kiếm, **When** tải lại hoặc mở trực tiếp URL đó, **Then** vẫn ở đúng công cụ, trong khung trang chung và không qua đăng nhập.

---

### User Story 4 - Đặt tên bộ và bỏ đúng icon (Priority: P3)

Khách đặt tên dễ nhớ cho bộ cục bộ và bỏ một mục không cần giữ, kể cả khi mục đó trùng tên với mục khác.

**Why this priority**: Hoàn thiện thao tác quản lý bộ cục bộ đã có trong FR-06.
**Independent Test**: Chuẩn bị bộ có hai mục trùng tên, đổi tên bộ, bỏ một mục rồi reload.

**Acceptance Scenarios**:

1. **US4/AC1 — FR-06**: **Given** bộ đang có tên, **When** khách nhập tên bộ mới hợp lệ và lưu cục bộ thành công, **Then** tên mới còn sau reload; tên chỉ có khoảng trắng báo lỗi tại trường và giữ tên cũ.
2. **US4/AC2 — FR-06**: **Given** hai mục cùng tên nhưng ID khác nhau, **When** bỏ một mục và lưu thành công, **Then** chỉ mục được chọn biến mất; mục còn lại cùng ảnh/nội dung vẫn giữ nguyên sau reload; nếu đã bỏ hết thì hiển thị bộ trống.
3. **US4/AC3 — FR-06**: **Given** đổi tên hoặc bỏ mục bị lỗi lưu, **When** nhận kết quả lỗi, **Then** không báo đã lưu, giữ tên đang nhập hoặc mục chưa bỏ để người dùng thử lại; bộ đã lưu trước đó không bị mất.

### Edge Cases

- Điều hướng bổ sung theo yêu cầu người dùng: sidebar có Thư viện SVG tới `/tools/svg-library`, đánh dấu trang hiện tại và giữ tên truy cập khi thu gọn; Tab/Enter mở đúng công cụ (FR-01-P03/P04, FR-06-L10).

- Hủy hộp chọn tệp hoặc thả lô rỗng không thay đổi bộ và không tạo kết quả thành công giả.
- Tên tệp có Unicode, khoảng trắng hoặc chuỗi giống thẻ đánh dấu được hiển thị như tên văn bản; không bị thực thi hoặc dùng làm định danh.
- Tệp trùng tên không bị ghi đè; tên gốc không bị tự đổi để giải quyết trùng. Hai lần chủ động chọn nhập cùng một tệp là hai lần thêm mục riêng.
- Một tệp hợp lệ nhưng lưu lỗi không được để lại mục thiếu nội dung/ảnh hoặc được tính thành công. Bộ đã có và các mục khác được giữ nguyên.
- Bộ đã lưu nhưng không có mục khớp bộ lọc khác với bộ chưa có mục; lỗi đọc dữ liệu khác với cả hai trạng thái đó.
- Nếu trình duyệt từ chối lưu cục bộ, báo rõ không lưu được; không tuyên bố có thể khôi phục sau reload. Nếu người dùng đã xóa dữ liệu website thì mở bộ trống, không hứa khôi phục phần đã xóa.
- Khi đang khôi phục dữ liệu có thông báo đang tải; chỉ kết luận bộ trống sau khi đọc thành công và xác nhận không có mục.
- SVG chứa tham chiếu nội bộ an toàn, như gradient được tham chiếu trong cùng tệp, được giữ nguyên; tham chiếu tài nguyên ngoài bị từ chối trước preview/lưu.
- Profile SVG tĩnh v1 nhận hình/path, nhóm, thuộc tính transform, defs/symbol/use, gradient/pattern, clipping/masking, text và filter tĩnh cùng cách tô màu/kiểu tĩnh nằm trong tập hỗ trợ. Tệp an toàn ngoài tập này bị từ chối với lý do “chưa hỗ trợ”; không đồng nhất lý do đó với nguy hiểm. Script, sự kiện và tài nguyên ngoài luôn bị từ chối, kể cả khi tệp đồng thời có cấu trúc chưa hỗ trợ.
- Ở 360 px, nút chọn tệp, lọc, xóa bộ lọc, đổi tên bộ và bỏ mục vẫn tiếp cận được; tên dài xuống dòng hoặc cuộn trong vùng riêng, không gây cuộn ngang toàn trang.

## Requirements *(mandatory)*

### Functional Requirements

Các mã có hậu tố dưới đây là các khoản chi tiết của **FR-01/FR-06 trong SRS**, không phải FR nghiệp vụ mới.

- **FR-01-P01**: Trang chủ và tìm kiếm PHẢI dùng cùng một danh mục gồm ID ổn định, tên, mô tả một dòng, từ khóa, nhóm, quyền truy cập và URL. Dùng bốn nhóm Thiết kế/Lập trình/Thời gian/Cá nhân của SRS; chỉ đăng ký công cụ đã triển khai, đợt này thêm Thư viện SVG ở nhóm Thiết kế. Nghiệm thu: US3/AC1–AC2.
- **FR-01-P02**: Tìm công cụ theo tên hoặc từ khóa, không phân biệt hoa thường và dấu tiếng Việt; truy vấn trống trả toàn bộ danh mục, không khớp có cách xóa bộ lọc. Nghiệm thu: US3/AC2–AC3.
- **FR-01-P03**: Thư viện SVG có URL công khai ổn định `/tools/svg-library`; mở từ trang chủ, kết quả tìm kiếm, liên kết trực tiếp hoặc reload đều mở đúng công cụ không cần tài khoản. Nghiệm thu: US1/AC1, US3/AC4.

- **FR-06-L01**: Cho chọn nhiều tệp và kéo thả vào bộ cục bộ; hiển thị rõ bộ trống, đang tải, tiến độ nhập, trạng thái từng tệp và tổng số thành công/lỗi. Nghiệm thu: US1/AC1–AC3, US2/AC5 và các Edge Cases.
- **FR-06-L02**: Mỗi SVG được chấp nhận có danh tính riêng, tên gốc, kích thước theo byte, ảnh xem trước và nội dung gốc được giữ nguyên. Không dùng tên để gộp/ghi đè mục, kể cả khi nội dung giống nhau. Nghiệm thu: US1/AC2, US2/AC1–AC2, US4/AC2.
- **FR-06-L03**: Chỉ nhận SVG tĩnh an toàn trong profile v1 đã chốt; kiểm tra trước preview hoặc lưu. Profile nhận các hình/path, nhóm, thuộc tính transform, tham chiếu nội bộ/gradient và kiểu tĩnh được hỗ trợ như mô tả ở Edge Cases. Tệp an toàn ngoài profile, gồm CSS transform và PNG nhúng, phải báo “chưa hỗ trợ”; tệp sai cấu trúc báo “không hợp lệ”; script/sự kiện/tài nguyên ngoài báo “không an toàn”, ưu tiên lý do nguy hiểm nếu một tệp đồng thời ngoài profile. Mọi tệp bị từ chối đều không preview/lưu và có tên/lý do; các tệp được hỗ trợ khác vẫn được xử lý. Giữ nguyên byte của tệp được chấp nhận, không tự sửa để ép vào profile. Nghiệm thu: US1/AC4 và Edge Cases.
- **FR-06-L04**: Mục chỉ được báo thành công sau khi lưu cục bộ được xác nhận; lỗi dung lượng/quyền lưu phải khác lỗi tệp, nêu tên mục chưa lưu và giữ bộ đã có. Chỉ mục hoàn chỉnh đã xác nhận mới được khôi phục như mục đã lưu. Nghiệm thu: US1/AC5–AC6.
- **FR-06-L05**: Trên cùng trình duyệt và website, khôi phục bộ còn lưu sau reload/đóng mở; không yêu cầu chọn lại tệp. Hiển thị lỗi đọc và cho thử lại, không ghi đè dữ liệu bởi trạng thái rỗng giả. Nghiệm thu: US2/AC1, US2/AC5.
- **FR-06-L06**: Lọc theo một phần tên gốc, không phân biệt hoa thường, trên toàn bộ bộ đã lưu kể cả mục chưa cuộn tới; truy vấn là văn bản thường. Có trạng thái không khớp và xóa bộ lọc mà không xóa dữ liệu. Nghiệm thu: US2/AC2–AC3.
- **FR-06-L07**: Khi mở lại, ưu tiên thông tin tên và ảnh thu nhỏ trong vùng nhìn thấy; không đọc toàn bộ SVG gốc để dựng lưới/tìm tên. Mục tiêu đo theo SRS mục 5. Nghiệm thu: US2/AC4, SC-003–SC-004.
- **FR-06-L08**: Cho đổi tên bộ và bỏ từng mục theo danh tính riêng; thay đổi đã lưu còn sau reload. Không báo lưu thành công nếu ghi lỗi; giữ dữ liệu để thử lại. Nghiệm thu: US4/AC1–AC3.
- **FR-06-L09**: Luồng cục bộ không gửi nội dung SVG, tên tệp, bộ hoặc từ khóa tìm kiếm ra máy chủ, telemetry hay log. Sau khi website đã tải, mất mạng không cản trở nhập/lọc/lưu cục bộ. Không tự đồng bộ khi mạng trở lại. Nghiệm thu: US1/AC7.
- **FR-01-P04 / FR-06-L10**: Các trang giữ khung chung và sidebar; điều khiển có nhãn, focus nhìn thấy, lỗi gần thao tác/trường liên quan, thông báo không chỉ bằng màu. Các thao tác chính dùng được bằng bàn phím, chọn tệp thay được kéo thả, bố cục dùng được ở 360 px. Nghiệm thu: US1/AC3, US3/AC4, US4/AC1–AC3 và SC-005.

### Key Entities *(include if feature involves data)*

- **Mục danh mục công cụ**: ID ổn định, tên, mô tả một dòng, từ khóa, một trong bốn nhóm, quyền truy cập và URL; Thư viện SVG là công cụ công khai.
- **Bộ SVG cục bộ**: Khóa cục bộ, tên bộ, thời điểm sửa và các mục thuộc bộ; không có chủ sở hữu tài khoản trong phạm vi này.
- **Mục SVG**: ID riêng, khóa bộ, tên gốc, kích thước byte, nội dung SVG gốc và ảnh xem trước; hai mục cùng tên vẫn là hai đối tượng riêng.
- **Kết quả lô nhập**: Tổng số tệp đã nhận, số đã xử lý, số thành công/lỗi và kết quả từng tệp kèm tên, trạng thái, lý do lỗi nếu có. Đây là kết quả của lần nhập; không yêu cầu lưu lịch sử lỗi qua reload.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001 — FR-06**: Với bộ trống, nhập 500 SVG an toàn trong profile v1 cộng 1 tệp hỏng cho đúng 500 mục đã lưu và 1 lỗi có tên; hai tệp trùng tên giữ nội dung/ID riêng; kết quả chọn tệp và kéo thả tương đương.
- **SC-002 — FR-06**: Reload và đóng/mở lại cùng URL trên cùng trình duyệt khôi phục 100% mục đã xác nhận lưu; tìm được cả hai mục trùng tên trước khi cuộn xuống cuối. Đổi tên bộ và bỏ một mục chỉ tác động đúng phần được chọn sau reload.
- **SC-003 — FR-06**: Theo điều kiện SRS: Chrome desktop, laptop 4 lõi/8 GB, bộ đã nhập 500 SVG trung bình 10 KB/tệp; đo 5 lần sau reload, lấy trung vị. Từ lúc mở lại URL đến khi lưới đầu có thể thao tác và ô lọc sẵn sàng không quá 2 giây. Ghi rõ phiên bản trình duyệt, cấu hình máy, bộ tệp, số lần và kết quả từng lần khi nghiệm thu.
- **SC-004 — FR-06**: Cùng bộ và môi trường SC-003, đo 5 lần lọc sau reload, lấy trung vị; từ lần gõ cuối đến kết quả đúng không quá 200 ms. Có bằng chứng việc mở lại/lọc không đọc toàn bộ nội dung gốc 500 tệp.
- **SC-005 — FR-01, FR-06**: Tất cả thao tác chính trong bốn user story hoàn thành được bằng bàn phím; kiểm tra thủ công cả chọn tệp và thả tệp, focus rõ, bố cục 360 px không che điều khiển hoặc gây cuộn ngang toàn trang.
- **SC-006 — FR-01**: Các truy vấn `THU VIEN SVG`, `icon`, `BIEU TUONG` đều tìm đúng mục công cụ; truy vấn không khớp có cách quay lại danh mục; mở/reload URL đích luôn tới đúng công cụ.
- **SC-007 — FR-06**: Toàn bộ tệp không an toàn trong bộ nghiệm thu bị từ chối trước preview/lưu, không thực thi hoặc tải tài nguyên ngoài; tệp an toàn ngoài profile cũng không preview/lưu nhưng có lý do “chưa hỗ trợ” riêng, không bị sửa nội dung để chấp nhận. Nghiệm thu ít nhất CSS transform, PNG nhúng và một tệp ngoài profile đồng thời có script để chứng minh ưu tiên lý do nguy hiểm. Kiểm tra network/log không có tên/nội dung SVG hoặc truy vấn được truyền/ghi ra ngoài. Mô phỏng hết dung lượng và lỗi đọc không làm mất mục đã lưu hay báo lưu thành công giả.

## Assumptions

- Phạm vi là phần công khai FR-01 và phần cục bộ FR-06. Đăng ký/đăng nhập/đăng xuất, nhãn/điều hướng công cụ riêng, đồng bộ cloud, quản lý nhiều thiết bị và mở/chỉnh SVG trong editor thuộc spec sau. Không thêm nút editor hoặc lưu cloud dẫn tới chức năng chưa có.
- Bản này dùng một bộ cục bộ mặc định, tên ban đầu “Bộ SVG của tôi”, cho đổi tên và bỏ từng mục theo FR-06. Tạo/chọn nhiều bộ không thuộc luồng được yêu cầu lần này.
- MVP đầu tiên gồm US1+US2 qua URL trực tiếp, bao phủ nhập → lọc → reload → tìm lại icon và đo hiệu năng bộ 500 SVG. US3 (danh mục/trang chủ) và US4 (đổi tên/bỏ mục) vẫn thuộc phạm vi feature hoàn chỉnh; không coi hoàn tất MVP là đã đạt các nghiệm thu riêng của hai story đó hoặc toàn bộ tiêu chí feature.
- Lưu trữ phụ thuộc cùng website, hồ sơ trình duyệt và dữ liệu chưa bị người dùng/trình duyệt xóa. Không hứa đồng bộ sang trình duyệt/thiết bị khác hoặc tồn tại sau khi kết thúc chế độ riêng tư.
- Việc chủ động nhập lại cùng tệp tạo mục mới; không bổ sung quy tắc loại trùng hoặc ghi đè. Giữ tên gốc và nội dung của mọi tệp đã được chấp nhận; chỉ đổi tên bộ.
- Lọc tên SVG tuân theo FR-06 (không phân biệt hoa thường); tìm công cụ ở trang chủ tuân theo FR-01 (thêm không phân biệt dấu tiếng Việt). Không mặc nhiên mở rộng tìm trong nội dung SVG.
- Không bổ sung hạn mức tệp tự chọn ngoài điều kiện nghiệm thu 500 icon; lỗi tài nguyên/lưu trữ phải báo trung thực theo từng tệp. Các quyết định kỹ thuật để đáp ứng quy mô và kiểm tra an toàn sẽ được xác định ở bước plan.
- Giữ nguyên mục tiêu hiệu năng đang ghi là đề xuất trong SRS và dùng làm ngưỡng nghiệm thu cho feature này theo yêu cầu đưa bộ 500 icon vào tiêu chí chấp nhận.
- Mâu thuẫn email/username và thông báo trong web/FCM không ảnh hưởng luồng cục bộ này; không quyết định thay trong spec này. Phạm vi nhập SVG cục bộ được chốt theo profile v1 và đồng bộ vào FR-06 của SRS; không bổ sung FR cấp SRS.
- Đặc tả này chưa phải bằng chứng triển khai: build, kiểm thử, đo hiệu năng, kiểm tra network và kiểm tra thủ công sẽ được thực hiện/ghi kết quả ở các bước implement và converge.
