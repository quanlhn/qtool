# Feature Specification: Tài khoản, ghi chú, nhắc nhở và đồng bộ bộ SVG

**Feature Branch**: `main` (giữ nguyên nhánh hiện tại)
**Feature Directory**: `specs/005-accounts-sync`
**Created**: 2026-12-08
**Status**: Đã triển khai theo [tasks.md](tasks.md); kết quả ở [validation.md](validation.md). Kiểm tra thủ công T026 còn mở.
**Input**: "Triển khai chức năng Tài khoản; đồng bộ bộ SVG; ghi chú; nhắc nhở (phần còn lại FR-01, FR-06; FR-02, FR-03), Dữ liệu riêng đúng chủ sở hữu, khôi phục được trên thiết bị khác. Triển khai Frontend như trước, Backend sử dụng java spring boot và postgresql… Phần thiết kế, cấu hình gửi thông báo push firebase và telegram sẽ cấu hình ở đợt phát triển sau" — đợt 4 trong mục 6 của SRS.

## Clarifications

### Session 2026-12-08

- Q: Đăng ký/đăng nhập bằng email hay username (SRS ghi email, CODING-PRINCIPLES ghi username)? → A: **Username + mật khẩu** (chủ dự án chốt). SRS được sửa theo; tài khoản không lưu email.
- Q: Nhắc nhở báo đến hạn bằng kênh nào khi push Firebase/Telegram để đợt sau? → A: **Thông báo trong web** (chủ dự án chốt). Push FCM khi web đóng thuộc đợt sau; CODING-PRINCIPLES §6 ghi rõ là đợt sau.

Các câu dưới do quy trình speckit-auto tự quyết theo phương án hợp lý nhất (chủ dự án có thể đổi khi review):

- Q: Quy mô và cách tìm ghi chú? → A: Tối đa 2.000 ghi chú mỗi tài khoản. Danh sách chỉ tải tiêu đề và lần sửa cuối; tìm theo tiêu đề/nội dung thực hiện ở máy chủ, nội dung đầy đủ chỉ tải khi mở một ghi chú.
- Q: Nhắc đã hoàn tất hiển thị thế nào? → A: Danh sách có hai phần: "Sắp tới và đã đến hạn" (theo hạn tăng dần) rồi "Hoàn tất" (hoàn tất gần nhất trước). Tối đa 1.000 nhắc mỗi tài khoản.
- Q: Thông báo được giữ bao lâu? → A: Giữ cho tới khi nhắc bị xóa; hộp thông báo hiển thị 50 thông báo mới nhất, đếm đủ số chưa đọc.
- Q: Hai tài khoản lần lượt dùng cùng trình duyệt cùng lưu thư viện cục bộ? → A: Liên kết thư viện cục bộ ↔ bộ trong tài khoản ghi theo từng tài khoản; tài khoản sau lưu thì tạo bộ riêng của mình, không ghi vào bộ của tài khoản trước.
- Q: Ghi đè có chủ ý khi xung đột ghi chú dựa trên gì? → A: Dựa trên phiên bản máy chủ vừa hiển thị; nếu máy chủ lại đổi tiếp trước khi ghi đè thì báo xung đột lần nữa.

## User Scenarios & Testing *(mandatory)*

Nguồn nghiệp vụ: [SRS](../../docs/SRS-Personal-Toolbox.md) FR-01 (phần tài khoản), FR-02, FR-03, FR-06 (lưu vào tài khoản); [hiến chương](../../.specify/memory/constitution.md) III; [CODING-PRINCIPLES](../../docs/CODING-PRINCIPLES.md) §2, §3, §7, §8. Mã yêu cầu bên dưới là phân rã của FR gốc. Các nghiệm thu là kế hoạch kiểm chứng, chưa phải kết quả chạy.

### User Story 1 - Đăng ký, đăng nhập và giữ phiên (Priority: P1)

Khách tạo tài khoản bằng username và mật khẩu, vào ngay sau khi đăng ký, quay lại website sau nhiều ngày vẫn đang đăng nhập, và đăng xuất trên máy dùng chung mà không để lại dữ liệu riêng.

**Why this priority**: Mọi dữ liệu riêng (ghi chú, nhắc nhở, bộ SVG trong tài khoản) phụ thuộc vào phiên đã xác thực.
**Independent Test**: Đăng ký, tải lại trang, xóa localStorage rồi tải lại, đăng xuất, đăng nhập sai/đúng; mở URL Ghi chú khi chưa đăng nhập.

**Acceptance Scenarios**:

1. **US1/AC1 — FR-01-A01/A02**: **Given** khách ở trang Đăng ký, **When** nhập username hợp lệ chưa dùng và mật khẩu hợp lệ, **Then** tài khoản được tạo, phiên bắt đầu ngay và header hiển thị username kèm nút Đăng xuất. Username đã có (không phân biệt hoa thường) báo lỗi tại ô username, giữ giá trị đã nhập.
2. **US1/AC2 — FR-01-A03**: **Given** tài khoản đã có, **When** đăng nhập sai username hoặc mật khẩu, **Then** nhận cùng một thông báo chung không cho biết phần nào sai; đăng nhập đúng thì vào phiên.
3. **US1/AC3 — FR-01-A04**: **Given** khách mở URL Ghi chú, **When** được chuyển tới Đăng nhập và đăng nhập thành công, **Then** quay về đúng URL Ghi chú ban đầu (nghiệm thu SRS FR-01). Đường dẫn quay lại chỉ là đường dẫn nội bộ của website.
4. **US1/AC4 — FR-01-A05**: **Given** phiên còn hạn, **When** tải lại trang hoặc xóa dữ liệu localStorage rồi tải lại, **Then** vẫn đăng nhập, không phải nhập lại mật khẩu. Tải lại không kéo dài hạn phiên.
5. **US1/AC5 — FR-01-A05**: **Given** phiên hết hạn hoặc không hợp lệ, **When** mở trang riêng hoặc thao tác lưu, **Then** chuyển tới Đăng nhập, nhớ URL đích; trang công khai vẫn dùng được. Nội dung đang soạn chưa lưu trên trang được giữ trên màn hình cho tới khi người dùng rời đi.
6. **US1/AC6 — FR-01-A06**: **Given** đang đăng nhập trên máy dùng chung, **When** đăng xuất, **Then** máy chủ chấm dứt phiên trên trình duyệt này; ghi chú, nhắc nhở, thông báo, bộ SVG trong tài khoản và username biến khỏi giao diện; nút quay lại của trình duyệt không hiển thị lại dữ liệu riêng.
7. **US1/AC7 — FR-01-A07**: **Given** mất mạng hoặc máy chủ lỗi khi khởi động, **When** website mở, **Then** hiển thị lỗi kết nối có Thử lại, tạm ẩn dữ liệu riêng; trang công khai vẫn dùng được.

---

### User Story 2 - Ghi chú văn bản thuần theo tài khoản (Priority: P1)

Người đã đăng nhập tạo, tìm, sửa và xóa ghi chú; mở trên thiết bị khác thấy cùng dữ liệu; hai tab cùng sửa không âm thầm ghi đè nhau.

**Why this priority**: Là dữ liệu riêng cơ bản nhất, có nghiệm thu xung đột phiên bản và quyền sở hữu.
**Independent Test**: Mở `/tools/notes`, tạo/tìm/sửa/xóa; sửa cùng ghi chú trên hai tab; tài khoản B gọi API ghi chú của A.

**Acceptance Scenarios**:

1. **US2/AC1 — FR-03-G01/G02**: **Given** đã đăng nhập, **When** tạo ghi chú có tiêu đề và nội dung rồi Lưu, **Then** chỉ báo đã lưu sau khi máy chủ xác nhận; danh sách hiển thị tiêu đề và lần sửa cuối, mới nhất lên đầu. Tiêu đề trống báo lỗi tại ô tiêu đề.
2. **US2/AC2 — FR-03-G03**: **Given** có nhiều ghi chú, **When** gõ từ khóa không dấu hoặc khác hoa thường, **Then** danh sách lọc theo tiêu đề và nội dung; không khớp có trạng thái rỗng và nút xóa bộ lọc.
3. **US2/AC3 — FR-03-G04**: **Given** ghi chú mở trên tab 1 và tab 2, **When** tab 1 lưu trước rồi tab 2 lưu, **Then** tab 2 báo xung đột, giữ nguyên bản nháp của tab 2 và cho xem bản mới trên máy chủ để đối chiếu, chép lại hoặc ghi đè có chủ ý (nghiệm thu SRS FR-03).
4. **US2/AC4 — FR-03-G05**: **Given** đang soạn, **When** lưu lỗi (mất mạng, 5xx, hết phiên), **Then** bản đang soạn được giữ nguyên và có Thử lại; rời trang khi có thay đổi chưa lưu có cảnh báo cho phép ở lại.
5. **US2/AC5 — FR-03-G06**: **Given** một ghi chú, **When** chọn Xóa, **Then** có hộp xác nhận; chỉ xóa khỏi danh sách sau khi máy chủ xác nhận.
6. **US2/AC6 — FR-COM-08**: **Given** tài khoản A có ghi chú, **When** tài khoản B mở URL chi tiết hoặc gọi trực tiếp API đọc/sửa/xóa ghi chú đó, **Then** không nhận được nội dung và không thay đổi được (nghiệm thu SRS FR-01).

---

### User Story 3 - Nhắc nhở có thông báo trong web (Priority: P2)

Người đã đăng nhập đặt nhắc nhở cho một thời điểm tương lai theo múi giờ, xem danh sách theo hạn, đổi hạn, hoàn tất hoặc xóa; khi mở website sau giờ hạn thấy đúng một thông báo cho mỗi lần đến hạn.

**Why this priority**: Phụ thuộc phiên (US1) và tác vụ nền máy chủ; giá trị cao nhưng sau ghi chú.
**Independent Test**: Mở `/tools/reminders`, đặt nhắc vài phút sau, đóng tab qua giờ hạn, mở lại thấy một thông báo; tải lại và chạy lại tác vụ nền không sinh trùng.

**Acceptance Scenarios**:

1. **US3/AC1 — FR-02-R01**: **Given** đã đăng nhập, **When** tạo nhắc nhở với tiêu đề, nội dung tùy chọn, ngày giờ và múi giờ (mặc định múi giờ thiết bị), **Then** nhắc được lưu; tiêu đề trống, ngày giờ không tồn tại hoặc không ở tương lai báo lỗi tại đúng trường.
2. **US3/AC2 — FR-02-R02**: **Given** nhiều nhắc nhở, **When** xem danh sách, **Then** sắp theo hạn gần nhất trước, hiển thị hạn theo múi giờ gốc của nhắc và trạng thái bằng chữ (Đang chờ / Đã đến hạn / Hoàn tất).
3. **US3/AC3 — FR-02-R03/R04**: **Given** nhắc đặt 09:00, **When** đóng web lúc 08:55 và mở lại lúc 09:10, **Then** thấy đúng một thông báo đến hạn trong hộp thông báo; tải lại trang và chạy lại tác vụ nền không sinh thông báo trùng (nghiệm thu SRS FR-02).
4. **US3/AC4 — FR-02-R05**: **Given** nhắc chưa đến hạn, **When** đánh dấu hoàn tất hoặc xóa trước hạn, **Then** không có thông báo nào được tạo cho nhắc đó.
5. **US3/AC5 — FR-02-R06**: **Given** nhắc chưa đến hạn, **When** sửa hạn sang thời điểm khác, **Then** lịch mới thay thế lịch cũ: chỉ thông báo theo hạn mới. Sửa hạn của nhắc đã đến hạn tạo một lần đến hạn mới.
6. **US3/AC6 — FR-02-R07**: **Given** đang mở website, **When** một nhắc đến hạn, **Then** hộp thông báo ở header hiển thị số chưa đọc bằng chữ trong vòng 60 giây mà không cần tải lại; mở thông báo dẫn tới nhắc tương ứng; đánh dấu đã đọc giảm số chưa đọc.
7. **US3/AC7 — FR-COM-08**: **Given** nhắc và thông báo của A, **When** B gọi trực tiếp API với ID của A, **Then** không đọc, sửa, hoàn tất, xóa hay đánh dấu đã đọc được.

---

### User Story 4 - Lưu bộ SVG vào tài khoản và mở trên thiết bị khác (Priority: P2)

Người dùng đã nhập icon vào thư viện cục bộ chọn Lưu vào tài khoản; mở website trên máy khác, đăng nhập và mở đúng bộ đó.

**Why this priority**: Hoàn tất FR-06 (phần tài khoản) và mục tiêu đợt 4 "khôi phục được trên thiết bị khác".
**Independent Test**: Nhập bộ 500 icon, Lưu vào tài khoản, ngắt mạng giữa chừng rồi thử lại; mở bằng profile trình duyệt khác; đăng xuất và kiểm tra không còn dữ liệu.

**Acceptance Scenarios**:

1. **US4/AC1 — FR-06-S01**: **Given** khách có bộ SVG cục bộ, **When** chọn Lưu vào tài khoản, **Then** được mời đăng nhập; bộ cục bộ giữ nguyên, sau khi đăng nhập quay về thư viện.
2. **US4/AC2 — FR-06-S02/S03**: **Given** đã đăng nhập và bộ cục bộ có 500 mục, **When** Lưu vào tài khoản, **Then** thấy tiến độ; chỉ báo đã lưu khi máy chủ xác nhận toàn bộ; bộ cục bộ không bị xóa hay đổi trong suốt quá trình.
3. **US4/AC3 — FR-06-S04**: **Given** đang lưu thì mất kết nối, **When** thử lại, **Then** tiếp tục từ chỗ dừng, không tải lại các mục máy chủ đã nhận và không tạo mục trùng.
4. **US4/AC4 — FR-06-S05**: **Given** bộ đã lưu từ thiết bị 1, **When** đăng nhập trên thiết bị 2 (profile trình duyệt khác) và mở bộ trong tài khoản, **Then** thấy đúng tên bộ, đủ mục với tên, kích thước, hình xem trước, lọc theo tên được và tải xuống đúng byte gốc (nghiệm thu SRS FR-06).
5. **US4/AC5 — FR-06-S03**: **Given** đã lưu, **When** đổi tên bộ, thêm hoặc bỏ mục cục bộ rồi Lưu lại, **Then** bộ trong tài khoản khớp bộ cục bộ sau lần lưu thành công đó.
6. **US4/AC6 — FR-06-S06**: **Given** đã mở bộ trong tài khoản trên máy dùng chung, **When** đăng xuất, **Then** giao diện và bộ nhớ trình duyệt không còn bản đã đồng bộ (nghiệm thu SRS FR-06); thư viện cục bộ của khách trên máy đó vẫn theo quy tắc cục bộ hiện có.
7. **US4/AC7 — FR-06-S07**: **Given** bộ vượt hạn mức tài khoản hoặc có mục quá cỡ, **When** lưu, **Then** báo rõ hạn mức và mục nào chưa lưu; không báo thành công.
8. **US4/AC8 — FR-COM-08**: **Given** bộ của A, **When** B gọi API với ID bộ hoặc mục của A, **Then** không đọc, ghi hay xóa được.

---

### Edge Cases

- **Phiên**: hết hạn giữa lúc soạn ghi chú; hai tài khoản đăng nhập lần lượt trên cùng trình duyệt (dữ liệu của tài khoản trước không hiện cho tài khoản sau); đăng nhập ở tab 1 rồi tab 2 vẫn mở trang công khai; đăng xuất ở tab 1 thì thao tác riêng tiếp theo ở tab 2 bị yêu cầu đăng nhập.
- **Đầu vào tài khoản**: username có dấu cách đầu/cuối được bỏ; ký tự ngoài tập cho phép, quá ngắn/dài báo lỗi tại trường; mật khẩu không bị cắt, không bị bỏ khoảng trắng; mật khẩu dài hơn giới hạn báo lỗi thay vì cắt ngầm.
- **URL quay lại**: đường dẫn ngoài website, `//host`, `javascript:` hoặc trang Đăng nhập/Đăng ký bị bỏ, quay về Trang chủ.
- **Ghi chú**: tiêu đề chỉ có khoảng trắng; nội dung rất dài tới giới hạn; xóa ghi chú đang mở ở tab khác thì tab đó báo ghi chú không còn khi lưu, giữ nháp; tìm với ký tự đặc biệt regex được hiểu nguyên văn.
- **Nhắc nhở**: giờ không tồn tại do chuyển giờ mùa hè trong múi giờ đã chọn bị từ chối; giờ lặp lại do chuyển giờ lấy lần xuất hiện đầu; múi giờ không hợp lệ bị từ chối; nhiều nhắc đến hạn cùng lúc tạo mỗi nhắc một thông báo; máy chủ khởi động lại sau giờ hạn vẫn tạo đúng một thông báo.
- **Đồng bộ SVG**: bộ cục bộ rỗng không cho lưu; tên trùng giữa các mục được giữ riêng theo ID; mục bị bỏ cục bộ trong lúc đang lưu; lưu đồng thời từ hai tab cùng bộ cho kết quả bằng một trong hai lần lưu hoàn chỉnh, không trộn nửa chừng; nội dung SVG từ máy chủ vẫn qua kiểm tra an toàn hiện có trước khi xem trước.
- **Chung**: API riêng trả lỗi dạng chung, không lộ dấu vết hệ thống; log không chứa mật khẩu, token, nội dung ghi chú/nhắc nhở hay SVG.

## Requirements *(mandatory)*

### Functional Requirements

#### Tài khoản và phiên — FR-01 (phần tài khoản)

- **FR-01-A01**: Đăng ký bằng username và mật khẩu. Username 3–32 ký tự gồm chữ thường a–z, số, dấu chấm, gạch dưới, gạch ngang; nhập hoa được đưa về chữ thường; duy nhất không phân biệt hoa thường. Mật khẩu 8–72 ký tự (byte UTF-8), không cắt, không bỏ khoảng trắng. Không yêu cầu xác minh hai bước.
- **FR-01-A02**: Đăng ký thành công PHẢI bắt đầu phiên ngay. Đăng ký và đăng nhập trả userId, username và thời điểm hết hạn phiên; không trả mật khẩu hay token trong nội dung phản hồi.
- **FR-01-A03**: Đăng nhập sai PHẢI trả một thông báo chung cho cả username không tồn tại và mật khẩu sai.
- **FR-01-A04**: Trang riêng (Ghi chú, Nhắc nhở) PHẢI chờ kết quả kiểm tra phiên trước khi hiển thị; chưa đăng nhập thì chuyển tới Đăng nhập và nhớ URL nội bộ đích, quay lại sau khi đăng nhập/đăng ký thành công. Chỉ chấp nhận đường dẫn nội bộ.
- **FR-01-A05**: Phiên có hạn một tháng lịch theo UTC kể từ lúc đăng nhập/đăng ký; tải lại không kéo dài hạn. Khi website mở, phiên được khôi phục từ máy chủ, kể cả khi localStorage đã bị xóa. Phiên hết hạn/không hợp lệ: xóa thông tin người dùng trên giao diện, trang công khai vẫn dùng được, trang riêng chuyển tới Đăng nhập.
- **FR-01-A06**: Đăng xuất PHẢI gọi máy chủ chấm dứt phiên trên trình duyệt này; sau khi thành công xóa username/userId và mọi dữ liệu riêng khỏi giao diện và bộ nhớ phiên. Thao tác thay đổi dữ liệu dùng phiên (kể cả đăng xuất) PHẢI có bảo vệ chống giả mạo yêu cầu từ trang khác.
- **FR-01-A07**: Mất mạng/lỗi máy chủ khi kiểm tra phiên: trạng thái phiên là chưa xác định, hiển thị lỗi kết nối có Thử lại, tạm ẩn dữ liệu riêng.
- **FR-01-A08**: Header PHẢI có vùng tài khoản: khi khách là liên kết Đăng nhập và Đăng ký; khi đã đăng nhập là username và nút Đăng xuất; dùng được bằng bàn phím, ở 360 px không tràn ngang. Trang Đăng nhập và Đăng ký có URL riêng, nhãn trường, lỗi gắn trường và liên kết qua lại.
- **FR-01-A09**: Nhắc nhở (FR-02) và Ghi chú (FR-03) chuyển từ popup thành liên kết hoạt động có nhãn "Yêu cầu đăng nhập"; sau feature có 16 mục hoạt động và 1 mục popup (FR-17). Trang chủ và ô tìm chức năng liệt kê chúng từ cùng danh mục.

#### Ghi chú — FR-03

- **FR-03-G01**: Tạo, xem, sửa ghi chú văn bản thuần, tối đa 2.000 ghi chú mỗi tài khoản: tiêu đề bắt buộc 1–200 ký tự sau khi bỏ khoảng trắng đầu/cuối; nội dung tùy chọn tối đa 100.000 ký tự.
- **FR-03-G02**: Danh sách hiển thị tiêu đề và lần sửa cuối, mới nhất lên đầu. Nút Lưu chỉ báo thành công sau phản hồi máy chủ.
- **FR-03-G03**: Tìm theo tiêu đề và nội dung (thực hiện ở máy chủ; danh sách chỉ mang tiêu đề và lần sửa cuối), không phân biệt hoa thường và dấu tiếng Việt, hiểu nguyên văn; trạng thái rỗng có xóa bộ lọc.
- **FR-03-G04**: Mỗi ghi chú có phiên bản; sửa dựa trên phiên bản cũ PHẢI bị từ chối là xung đột. Giao diện giữ bản nháp, hiển thị bản hiện tại trên máy chủ và cho chọn: chép bản máy chủ vào nháp hoặc ghi đè có chủ ý bằng bản nháp (dựa trên phiên bản máy chủ vừa hiển thị; máy chủ đổi tiếp thì xung đột lần nữa).
- **FR-03-G05**: Lưu lỗi giữ nguyên bản đang soạn và cho Thử lại. Rời ghi chú có thay đổi chưa lưu (chuyển trang, đổi ghi chú, tải lại) PHẢI có cảnh báo cho phép ở lại.
- **FR-03-G06**: Xóa có hộp xác nhận; chỉ cập nhật danh sách sau khi máy chủ xác nhận.

#### Nhắc nhở — FR-02

- **FR-02-R01**: Tạo nhắc với tiêu đề bắt buộc (1–200 ký tự), nội dung tùy chọn (tối đa 2.000 ký tự), ngày giờ địa phương và múi giờ IANA (mặc định múi giờ thiết bị). Thời điểm PHẢI ở tương lai tại lúc lưu và tồn tại trong múi giờ đó.
- **FR-02-R02**: Danh sách gồm phần "Sắp tới và đã đến hạn" sắp theo hạn tăng dần và phần "Hoàn tất" (hoàn tất gần nhất trước), tối đa 1.000 nhắc mỗi tài khoản; hiển thị hạn theo múi giờ gốc kèm tên múi giờ và trạng thái bằng chữ.
- **FR-02-R03**: Máy chủ lưu thời điểm hạn theo UTC cùng múi giờ gốc, và PHẢI tạo đúng một thông báo cho mỗi lần đến hạn (mỗi cặp nhắc + phiên bản lịch), kể cả khi web đóng lúc đến hạn hoặc máy chủ chạy lại tác vụ.
- **FR-02-R04**: Thông báo đến hạn được tạo chậm nhất 60 giây sau giờ hạn khi máy chủ hoạt động; nếu máy chủ ngừng qua giờ hạn thì tạo ngay khi hoạt động lại.
- **FR-02-R05**: Nhắc đã hoàn tất hoặc bị xóa trước hạn PHẢI không phát thông báo. Xóa nhắc xóa luôn thông báo của nó.
- **FR-02-R06**: Sửa hạn tạo phiên bản lịch mới thay thế lịch cũ; chỉ hạn mới được thông báo. Nhắc hoàn tất có thể mở lại bằng cách sửa hạn sang tương lai.
- **FR-02-R07**: Hộp thông báo trong header (chỉ khi đã đăng nhập) hiển thị số thông báo chưa đọc bằng chữ, 50 thông báo mới nhất trước, mở thông báo đi tới nhắc tương ứng, đánh dấu đã đọc từng cái hoặc tất cả. Khi web đang mở, thông báo mới xuất hiện trong vòng 60 giây và ngay khi quay lại tab. Push khi web đóng thuộc đợt sau.

#### Lưu bộ SVG vào tài khoản — FR-06 (phần tài khoản)

- **FR-06-S01**: Thư viện SVG có thao tác Lưu vào tài khoản. Khách chọn thao tác này được mời đăng nhập, bộ cục bộ giữ nguyên và sau khi đăng nhập quay về thư viện.
- **FR-06-S02**: Lưu chỉ gửi bộ cục bộ (tên bộ, ID, tên, kích thước và byte gốc từng mục) khi người dùng chọn Lưu; không tự đồng bộ nền. Có tiến độ (đã gửi/tổng) và chỉ báo thành công khi máy chủ xác nhận cả bộ.
- **FR-06-S03**: Sau một lần lưu thành công, bộ trong tài khoản khớp bộ cục bộ: cùng tên, cùng tập mục theo ID; mục bị bỏ cục bộ được bỏ khỏi bộ tài khoản ở lần lưu đó. Bộ cục bộ không bị xóa hay đổi bởi thao tác lưu.
- **FR-06-S04**: Mỗi mục được nhận diện bằng ID; gửi lại cùng mục là thao tác lặp an toàn. Thử lại sau mất kết nối bỏ qua mục máy chủ đã nhận đúng byte và tiếp tục phần còn lại. Bộ trong tài khoản chỉ đổi tập mục khi xác nhận lần lưu, không trộn nửa chừng.
- **FR-06-S05**: Người đã đăng nhập thấy danh sách bộ trong tài khoản và mở được một bộ trên bất kỳ thiết bị nào: tên bộ, lưới mục có tên, kích thước, hình xem trước, lọc theo tên, tải xuống đúng byte gốc. Hình xem trước chỉ hiển thị sau kiểm tra an toàn SVG hiện có. Mở bộ chỉ tải danh sách mục trước, nội dung từng mục khi cần hiển thị hoặc tải xuống.
- **FR-06-S06**: Dữ liệu bộ trong tài khoản chỉ nằm trong bộ nhớ trang và không được ghi vào kho cục bộ của trình duyệt; phản hồi máy chủ cho dữ liệu riêng không được lưu cache. Đăng xuất xóa chúng khỏi giao diện.
- **FR-06-S07**: Hạn mức mỗi tài khoản: tối đa 2.000 mục, tổng 50 MiB nội dung SVG; mỗi mục tối đa 1 MiB. Vượt hạn mức báo rõ, liệt kê mục chưa lưu, không báo thành công.

#### Quy tắc chung trong phạm vi

- **FR-COM-08 (FR-01, FR-02, FR-03, FR-06)**: Mọi thao tác trên ghi chú, nhắc nhở, thông báo và bộ SVG trong tài khoản PHẢI lấy danh tính từ phiên đã xác thực ở máy chủ và chỉ cho chủ sở hữu; tài nguyên của tài khoản khác được đối xử như không tồn tại. Không dùng userId từ trình duyệt để cấp quyền.
- **FR-COM-09 (FR-01–FR-03, FR-06)**: Mật khẩu, token, nội dung ghi chú/nhắc nhở và SVG không xuất hiện trong log, URL hay thông báo lỗi. Lỗi trả về theo một dạng chung có mã lỗi nghiệp vụ và thông báo tiếng Việt an toàn.
- **FR-COM-10 (FR-01–FR-03, FR-06)**: Mọi trang mới dùng khung trang chung, có nhãn trường, lỗi gắn trường, trạng thái rỗng/đang tải/lỗi có Thử lại, thao tác chính bằng bàn phím, trạng thái không chỉ bằng màu; ở 360 px không tràn ngang.
- **FR-COM-11 (API)**: Mọi endpoint được mô tả trong hợp đồng API chung, gồm xác thực bằng cookie, yêu cầu chống giả mạo yêu cầu, schema lỗi và ví dụ.

### Key Entities *(include if feature involves data)*

- **Tài khoản**: ID, username (duy nhất, chữ thường), mật khẩu đã băm, thời điểm tạo. Không lưu email.
- **Phiên**: gắn với tài khoản, thời điểm phát hành và hết hạn (một tháng lịch UTC); tồn tại trong cookie trình duyệt do máy chủ quản lý.
- **Ghi chú**: ID, chủ sở hữu, tiêu đề, nội dung, phiên bản, thời điểm tạo/cập nhật.
- **Nhắc nhở**: ID, chủ sở hữu, tiêu đề, nội dung, hạn UTC, múi giờ gốc, ngày giờ địa phương đã nhập, trạng thái (đang chờ/đã đến hạn/hoàn tất), phiên bản lịch.
- **Thông báo**: ID, chủ sở hữu, nhắc nhở, phiên bản lịch, thời điểm tạo, đã đọc; duy nhất theo nhắc + phiên bản lịch.
- **Bộ SVG trong tài khoản**: ID, chủ sở hữu, tên, thời điểm cập nhật, tập mục đã xác nhận.
- **Mục SVG trong tài khoản**: ID (trùng ID mục cục bộ), bộ, tên gốc, kích thước, mã băm nội dung, byte SVG gốc.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001 — FR-01**: Đăng ký vào thẳng phiên; tải lại và xóa localStorage vẫn đăng nhập; khách mở URL Ghi chú, đăng nhập và quay về đúng URL trong cả 3 lần thử; đăng xuất không còn username/dữ liệu riêng trên giao diện.
- **SC-002 — FR-COM-08**: Kiểm thử tích hợp chứng minh tài khoản B nhận "không tồn tại" và không thay đổi được dữ liệu cho 100% thao tác đọc/sửa/xóa/đánh dấu trên ghi chú, nhắc nhở, thông báo, bộ và mục SVG của A.
- **SC-003 — FR-03**: Kịch bản hai tab cho xung đột ở tab lưu sau, bản nháp được giữ nguyên ký tự; lưu lỗi khi mất mạng không mất nội dung đang soạn.
- **SC-004 — FR-02**: Nhắc đến hạn khi web đóng sinh đúng 1 thông báo; chạy lại tác vụ nền 3 lần vẫn 1; nhắc hoàn tất/xóa trước hạn sinh 0; sửa hạn chỉ sinh thông báo theo hạn mới; khi web mở, thông báo xuất hiện trong ≤ 60 giây.
- **SC-005 — FR-06**: Bộ 500 icon (có hai tệp trùng tên) lưu thành công, mở ở profile trình duyệt khác thấy 500 mục, tìm được cả hai mục trùng tên, tải xuống khớp byte; ngắt kết nối giữa chừng rồi thử lại không tạo mục trùng và không gửi lại mục đã nhận.
- **SC-006 — FR-COM-09/10/11**: Log của các kịch bản trên không chứa mật khẩu, token hay nội dung người dùng; hợp đồng API parse được và khớp các endpoint; mọi thao tác chính hoàn thành bằng bàn phím, 360 px không tràn ngang.

## Assumptions

- Feature gồm phần còn lại của FR-01 (tài khoản), FR-02, FR-03 và FR-06 (lưu vào tài khoản) theo đợt 4 của SRS. FR-17 (Telegram) và push FCM khi web đóng thuộc đợt sau; FR-17 vẫn là popup.
- Danh tính là username + mật khẩu; không có email nên **chưa có khôi phục mật khẩu** trong đợt này (người quên mật khẩu không tự lấy lại được). Đây là phương thức khôi phục tài khoản mà SRS yêu cầu chốt trước đợt 4; có thể bổ sung ở đợt sau.
- Không có đổi mật khẩu, xóa tài khoản, giới hạn số lần đăng nhập sai hay thu hồi phiên phía máy chủ trong đợt này; đăng xuất chấm dứt phiên trên trình duyệt hiện tại (theo CODING-PRINCIPLES §2).
- Hạn mức SVG theo tài khoản (2.000 mục / 50 MiB / 1 MiB mỗi mục) là đề xuất bản đầu, đủ cho bộ nghiệm thu 500 × 10 KB; SRS yêu cầu chốt hạn mức trước đợt 4.
- Bộ SVG trong tài khoản mở ở chế độ xem: xem trước, lọc, tải xuống. Chỉnh sửa trực tiếp hoặc chép bộ tài khoản vào thư viện cục bộ ngoài phạm vi; mỗi thư viện cục bộ (một bộ) trên một trình duyệt liên kết với một bộ trong tài khoản của người đã lưu nó, ghi theo từng tài khoản.
- Thông báo trong web dùng cơ chế hỏi máy chủ định kỳ khi trang mở (không cần quyền trình duyệt); âm thanh khi đến hạn, email và Telegram ngoài phạm vi.
- Ghi chú chỉ là văn bản thuần; không có thẻ, ghim hay lịch sử phiên bản.
- Thư viện SVG cục bộ của khách trên máy dùng chung vẫn theo quy tắc cục bộ của feature 002; đăng xuất không xóa nó vì đó không phải dữ liệu tài khoản.
- Frontend và API cùng origin qua `/api`; triển khai thật dùng HTTPS. Chạy cục bộ cần PostgreSQL với thông tin kết nối do người dùng cung cấp.
