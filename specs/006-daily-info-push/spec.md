# Feature Specification: Thông tin hàng ngày, push Firebase, Telegram và cài đặt thông báo

**Feature Branch**: `main` (giữ nguyên nhánh hiện tại)
**Feature Directory**: `specs/006-daily-info-push`
**Created**: 2026-12-08
**Status**: Implemented — chờ kiểm tra thủ công T015
**Input**: "triển khai chức năng thông tin hàng ngày và thông báo push firebase, telegram, tạo file doc hướng dẫn kết nối backend với firebase và telegram. cài đặt thông báo (qua push hoặc telegram hoặc cả hai). Cập nhật chức năng Nhắc nhở với thông báo đã cấu hình." — đợt 5 trong mục 6 của SRS (FR-17) cùng kênh push FCM/Telegram cho FR-02 mà feature 005 để lại đợt sau.

## Clarifications

### Session 2026-12-08

- Q: Kênh thông báo khi web đóng là gì? → A: **Push Firebase (FCM) và Telegram, người dùng chọn một hoặc cả hai** (chủ dự án yêu cầu trực tiếp trong lần giao việc này). Hộp thông báo trong web của feature 005 vẫn giữ, luôn bật; push/Telegram là kênh bổ sung. Đây chính là "đợt sau" đã ghi trong SRS và CODING-PRINCIPLES §6, không phải tự chọn giữa web và FCM.

Các câu dưới do quy trình speckit-auto tự quyết theo phương án hợp lý nhất (chủ dự án có thể đổi khi review):

- Q: Người dùng liên kết Telegram thế nào? → A: Trang Cài đặt thông báo tạo mã liên kết dùng một lần, hết hạn sau 10 phút, mở bot qua đường dẫn `t.me/<bot>?start=<mã>`; bot nhận lệnh `/start <mã>` thì gắn cuộc trò chuyện đó với tài khoản và trả lời xác nhận. Mỗi tài khoản một cuộc trò chuyện Telegram.
- Q: Push gắn theo gì? → A: Theo từng trình duyệt: người dùng bật push trên trình duyệt đang dùng (xin quyền khi bấm), có thể bật trên nhiều trình duyệt; tắt hoặc đăng xuất gỡ liên kết của trình duyệt đó.
- Q: Kênh cho Nhắc nhở và cho Thông tin hàng ngày cấu hình chung hay riêng? → A: Riêng. Cài đặt thông báo chọn kênh cho Nhắc nhở (Push, Telegram, cả hai hoặc chỉ trong web); trang Thông tin hàng ngày chọn kênh của bản tin (Push, Telegram hoặc cả hai). Liên kết kênh (Telegram, trình duyệt push) dùng chung.
- Q: Bài báo lấy từ đâu, mấy bài? → A: Một bài mới nhất trong các chủ đề đã chọn (tối đa 3 chủ đề) từ nguồn RSS công khai theo ngôn ngữ chọn: tiếng Việt (VnExpress) hoặc tiếng Anh (BBC News). Danh sách chủ đề cố định.
- Q: Thời tiết theo vị trí nào? → A: Chọn một thành phố trong danh sách cố định các thành phố Việt Nam; dự báo trong ngày (trạng thái, nhiệt độ thấp/cao, khả năng mưa) từ dịch vụ thời tiết công khai không cần khóa.
- Q: Lịch âm và thông tin ngày tính thế nào? → A: Tính trên máy chủ theo lịch âm Việt Nam (múi giờ UTC+7): ngày/tháng/năm âm (tháng nhuận), can chi ngày/tháng/năm, ngày hoàng đạo/hắc đạo (theo 12 thần trực ngày), giờ hoàng đạo, ngũ hành nạp âm của ngày và ngày kỵ (Nguyệt kỵ, Tam nương). Không phụ thuộc dịch vụ ngoài.
- Q: "Lời nhắc/ghi chú có trong hôm nay" là gì? → A: Tiêu đề các nhắc nhở chưa hoàn tất có hạn trong ngày hôm nay và tiêu đề các ghi chú được tạo hoặc sửa trong ngày hôm nay, theo múi giờ của lịch gửi; không gửi nội dung.
- Q: Máy chủ ngừng đúng giờ gửi thì sao? → A: Gửi bù khi hoạt động lại nếu trễ không quá 60 phút; trễ hơn thì bỏ lần đó và chờ lần kế tiếp. Mỗi lần theo lịch gửi tối đa một lần.
- Q: Gửi qua kênh ngoài lỗi thì sao? → A: Mỗi thông báo/bản tin được gửi tối đa một lần cho mỗi kênh, không tự thử lại; thông báo trong web vẫn có. Telegram báo bot bị chặn thì gỡ liên kết Telegram; Firebase báo trình duyệt không còn hợp lệ thì gỡ trình duyệt đó.

### Session 2026-12-08 (speckit-clarify)

- Q: Sau khi gửi `/start` trong Telegram, trang biết đã liên kết bằng cách nào? → A: Trang tải lại trạng thái khi tab được hiển thị lại và có nút "Kiểm tra lại"; không cần tải lại cả trang.
- Q: Đơn vị và ngôn ngữ thời tiết? → A: Độ C, phần trăm khả năng mưa, mô tả trạng thái bằng tiếng Việt.

## User Scenarios & Testing *(mandatory)*

Nguồn nghiệp vụ: [SRS](../../docs/SRS-Personal-Toolbox.md) FR-02, FR-17; [hiến chương](../../.specify/memory/constitution.md) II, III; [CODING-PRINCIPLES](../../docs/CODING-PRINCIPLES.md) §6, §8. Mã yêu cầu bên dưới là phân rã của FR gốc. Các nghiệm thu là kế hoạch kiểm chứng, chưa phải kết quả chạy.

### User Story 1 - Liên kết Telegram và push, chọn kênh cho Nhắc nhở (Priority: P1)

Người đã đăng nhập mở Cài đặt thông báo, liên kết Telegram, bật push trên trình duyệt đang dùng, chọn Nhắc nhở gửi qua Push, Telegram hay cả hai; khi một nhắc đến hạn lúc web đóng, họ nhận tin trên điện thoại/máy tính.

**Why this priority**: Là nền cho mọi tin gửi ra ngoài web (cả FR-17) và hoàn tất FR-02 với kênh khi web đóng.
**Independent Test**: Liên kết Telegram bằng mã, bật push, chọn "cả hai", đặt nhắc vài phút sau, đóng tab; nhận đúng một tin trên Telegram và một push; mở lại web thấy một thông báo trong web.

**Acceptance Scenarios**:

1. **US1/AC1 — FR-COM-12**: **Given** đã đăng nhập và máy chủ đã cấu hình bot, **When** bấm Liên kết Telegram, **Then** nhận đường dẫn mở bot kèm mã dùng một lần hết hạn sau 10 phút; gửi `/start` với mã đó trong bot thì bot trả lời xác nhận và trang hiển thị "Đã liên kết" khi quay lại tab hoặc bấm Kiểm tra lại. Mã sai, đã dùng hoặc hết hạn không liên kết và bot báo mã không hợp lệ.
2. **US1/AC2 — FR-COM-12**: **Given** đã liên kết Telegram, **When** bấm Hủy liên kết, **Then** không còn tin nào được gửi tới cuộc trò chuyện đó. Nếu người dùng chặn bot, lần gửi kế tiếp gỡ liên kết và trang hiển thị "Chưa liên kết".
3. **US1/AC3 — FR-COM-13**: **Given** trình duyệt hỗ trợ push và máy chủ đã cấu hình Firebase, **When** bấm Bật push trên trình duyệt này, **Then** trình duyệt hỏi quyền; cho phép thì trang hiển thị "Đã bật trên trình duyệt này"; từ chối hoặc không hỗ trợ thì hiển thị lý do, mọi chức năng web khác vẫn dùng được.
4. **US1/AC4 — FR-COM-13**: **Given** push đã bật trên trình duyệt dùng chung, **When** đăng xuất hoặc tắt push trên trình duyệt này, **Then** tài khoản đó không còn nhận push trên trình duyệt này; người đăng nhập tiếp theo bật push thì chỉ tài khoản mới nhận.
5. **US1/AC5 — FR-02-R08**: **Given** Cài đặt thông báo, **When** chọn kênh Nhắc nhở (Push, Telegram, cả hai, hoặc bỏ cả hai = chỉ trong web) và Lưu, **Then** chỉ báo đã lưu sau khi máy chủ xác nhận; chọn kênh chưa liên kết (Telegram chưa liên kết, chưa có trình duyệt bật push) báo lỗi tại lựa chọn đó.
6. **US1/AC6 — FR-02-R09**: **Given** Nhắc nhở chọn "cả hai", **When** một nhắc đến hạn lúc web đóng, **Then** trong vòng 60 giây sau hạn có đúng một tin Telegram và một push trên mỗi trình duyệt đã bật, kèm tiêu đề và giờ hạn; nhấn push mở đúng nhắc nhở trong web (sau kiểm tra phiên). Chạy lại tác vụ nền không gửi lại. Thông báo trong web vẫn được tạo như trước.
7. **US1/AC7 — FR-02-R09**: **Given** web đang mở và có tab hiển thị, **When** push của một nhắc tới trình duyệt đó, **Then** chỉ hộp thông báo trong web cập nhật, không hiện thêm thông báo hệ điều hành trùng lặp.
8. **US1/AC8 — FR-COM-08**: **Given** tài khoản A đã liên kết, **When** tài khoản B gọi API cài đặt/gỡ trình duyệt/hủy liên kết, **Then** chỉ tác động lên dữ liệu của B; B không đọc được trạng thái kênh của A.

---

### User Story 2 - Cài đặt và nhận Thông tin hàng ngày (Priority: P1)

Người đã đăng nhập chọn nội dung bản tin (bài báo theo chủ đề, thời tiết, lịch dương/âm và thông tin ngày, nhắc nhở/ghi chú hôm nay), chọn lặp hằng ngày hoặc các thứ trong tuần và giờ nhận, chọn kênh; đúng giờ đã chọn họ nhận một bản tin.

**Why this priority**: Là FR-17, mục duy nhất còn "chưa phát triển" trên sidebar.
**Independent Test**: Mở `/tools/daily-info`, chọn đủ 4 nhóm nội dung, giờ = hiện tại + 2 phút, kênh Telegram; nhận đúng một bản tin; bấm Gửi thử ngay để xem nội dung.

**Acceptance Scenarios**:

1. **US2/AC1 — FR-17-D01**: **Given** đã đăng nhập, **When** mở Thông tin hàng ngày, **Then** thấy cài đặt hiện tại (lần đầu: tắt, mặc định lịch, thời tiết, lặp hằng ngày 07:00, múi giờ thiết bị); khách mở URL được chuyển tới Đăng nhập và quay lại đúng trang.
2. **US2/AC2 — FR-17-D02/D03/D04**: **Given** trang cài đặt, **When** chọn nội dung, lặp (Hằng ngày hoặc ít nhất một thứ trong tuần), giờ nhận, múi giờ và kênh rồi Lưu, **Then** chỉ báo đã lưu sau khi máy chủ xác nhận và hiển thị lần gửi kế tiếp theo giờ địa phương. Bật mà không chọn nội dung nào, không chọn thứ nào, giờ sai định dạng, quá 3 chủ đề hoặc kênh chưa liên kết thì báo lỗi tại đúng trường, giữ nguyên lựa chọn.
3. **US2/AC3 — FR-17-D05**: **Given** bản tin bật, lặp Thứ 2–Thứ 6 lúc 07:00 Asia/Ho_Chi_Minh, **When** tới 07:00 thứ Hai, **Then** gửi đúng một bản tin qua các kênh đã chọn trong vòng 60 giây; thứ Bảy không gửi; chạy lại tác vụ nền không gửi lại.
4. **US2/AC4 — FR-17-C01**: **Given** chọn Lịch, **When** bản tin ngày 17/02/2026 được tạo, **Then** có dương lịch "Thứ Ba, 17/02/2026", âm lịch "Mùng 1/1 năm Bính Ngọ", can chi ngày/tháng/năm, ngày hoàng đạo hay hắc đạo, danh sách giờ hoàng đạo, ngũ hành của ngày và ngày kỵ nếu có.
5. **US2/AC5 — FR-17-N01/W01**: **Given** chọn Tin tức (ngôn ngữ, chủ đề) và Thời tiết (thành phố), **When** bản tin được tạo, **Then** có tiêu đề + đường dẫn một bài mới nhất trong các chủ đề và dự báo trong ngày của thành phố; nguồn nào lỗi thì dòng đó ghi "chưa lấy được", phần còn lại vẫn gửi.
6. **US2/AC6 — FR-17-T01**: **Given** chọn Nhắc nhở/ghi chú hôm nay, **When** bản tin được tạo, **Then** liệt kê tiêu đề các nhắc chưa hoàn tất có hạn trong hôm nay (kèm giờ) và tiêu đề ghi chú tạo/sửa hôm nay; không có thì ghi "Không có". Không gửi nội dung ghi chú/nhắc.
7. **US2/AC7 — FR-17-D06**: **Given** đã lưu cài đặt, **When** bấm Gửi thử ngay, **Then** bản tin được tạo ngay, gửi qua các kênh đã chọn, trang hiển thị nội dung và kết quả từng kênh; lịch gửi không đổi.
8. **US2/AC8 — FR-17-D05**: **Given** máy chủ ngừng lúc 07:00 và chạy lại lúc 07:30, **When** tác vụ nền chạy, **Then** gửi bù một bản tin; nếu chạy lại lúc 08:30 (trễ hơn 60 phút) thì bỏ lần đó và lần kế tiếp vẫn đúng lịch.

---

### User Story 3 - Hướng dẫn kết nối backend với Firebase và Telegram (Priority: P2)

Người triển khai đọc tài liệu, tạo bot Telegram và dự án Firebase, đặt biến môi trường cho backend, khởi động và kiểm tra kết nối bằng chức năng Gửi thử.

**Why this priority**: Không có cấu hình thì kênh ngoài không hoạt động; tài liệu được yêu cầu trực tiếp.
**Independent Test**: Làm theo tài liệu trên máy mới cho tới khi nhận được tin thử trên Telegram và push.

**Acceptance Scenarios**:

1. **US3/AC1 — FR-COM-15**: **Given** tài liệu `docs/NOTIFICATION-CHANNELS-SETUP.md`, **When** làm theo từng bước, **Then** biết cách tạo bot (BotFather), lấy token, đặt biến môi trường; tạo dự án Firebase, khóa tài khoản dịch vụ, cấu hình web app và khóa VAPID; yêu cầu HTTPS; cách kiểm tra và xử lý lỗi thường gặp. Không có bí mật thật trong tài liệu.
2. **US3/AC2 — FR-COM-15**: **Given** máy chủ chưa cấu hình Telegram hoặc Firebase, **When** mở Cài đặt thông báo, **Then** kênh tương ứng hiển thị "Máy chủ chưa cấu hình", không có nút bật; phần còn lại của website và thông báo trong web vẫn hoạt động; máy chủ khởi động bình thường.
3. **US3/AC3 — FR-COM-15**: **Given** đã liên kết kênh, **When** bấm Gửi thử ở Cài đặt thông báo, **Then** nhận một tin thử qua từng kênh đã liên kết và trang hiển thị kết quả từng kênh.

---

### Edge Cases

- **Telegram**: gửi `/start` không kèm mã hoặc mã của tài khoản khác đã hết hạn; một cuộc trò chuyện Telegram liên kết lại với tài khoản khác (liên kết cũ bị thay); bot bị chặn; token bot sai (máy chủ ghi lỗi không kèm token, kênh coi như chưa cấu hình được); tin dài hơn giới hạn Telegram được cắt gọn.
- **Push**: quyền đã bị từ chối trước đó (hướng dẫn mở lại trong cài đặt trình duyệt); trình duyệt không hỗ trợ service worker/push; đăng xuất khi mất mạng (không gỡ được liên kết thì báo lỗi, không coi là đã gỡ); cùng trình duyệt đổi tài khoản; token push đổi; Firebase báo token không hợp lệ.
- **Nhắc nhở**: nhắc hoàn tất/xóa trước hạn không gửi kênh nào; sửa hạn gửi theo hạn mới; đổi kênh sau khi nhắc đã đến hạn không gửi lại; nhiều nhắc cùng lúc gửi mỗi nhắc một tin.
- **Bản tin**: múi giờ có chuyển giờ mùa hè (giờ không tồn tại lấy giờ hợp lệ kế tiếp, giờ lặp gửi một lần); tắt bản tin trước giờ gửi; đổi giờ sang thời điểm đã qua trong hôm nay thì lần kế tiếp là ngày hợp lệ sau; nguồn tin/thời tiết chậm hoặc lỗi không chặn bản tin; không còn kênh nào liên kết thì bỏ lần gửi và trang báo cần liên kết kênh.
- **Chung**: log không chứa token bot, khóa Firebase, token push, mã liên kết hay nội dung tin; cấu hình thiếu không làm máy chủ dừng.

## Requirements *(mandatory)*

### Functional Requirements

#### Kênh thông báo dùng chung

- **FR-COM-12 (Telegram)**: Người đã đăng nhập liên kết một cuộc trò chuyện Telegram với tài khoản bằng mã dùng một lần (hết hạn 10 phút) gửi qua bot; xem trạng thái liên kết; hủy liên kết. Bot trả lời xác nhận hoặc báo mã không hợp lệ. Bot bị chặn thì tự gỡ liên kết. Một cuộc trò chuyện chỉ thuộc một tài khoản tại một thời điểm.
- **FR-COM-13 (Push trình duyệt)**: Người đã đăng nhập bật push cho trình duyệt đang dùng (chỉ xin quyền khi bấm), xem trình duyệt này đã bật chưa và số trình duyệt đã bật, tắt trên trình duyệt này. Đăng xuất gỡ liên kết push của trình duyệt này trước khi kết thúc phiên. Cùng trình duyệt liên kết với tài khoản mới thì không còn thuộc tài khoản cũ. Firebase báo không hợp lệ thì ngừng gửi tới trình duyệt đó. Khi có tab web đang hiển thị, push không hiện thông báo hệ điều hành mà làm mới hộp thông báo trong web; nhấn thông báo mở đường dẫn nội bộ tương ứng rồi kiểm tra phiên.
- **FR-COM-14 (Dữ liệu gửi ra ngoài)**: Chỉ khi người dùng đã liên kết kênh và chọn kênh đó, máy chủ gửi qua Telegram/Firebase: tiêu đề + giờ hạn nhắc nhở (FR-02-R09) hoặc nội dung bản tin (FR-17), và tin thử. Lý do: thông báo khi web đóng. Không gửi nội dung ghi chú, nội dung nhắc nhở hay dữ liệu tiện ích cục bộ. Thông tin xác thực dịch vụ chỉ ở máy chủ; log không chứa token, khóa, mã liên kết, token push hay nội dung tin.
- **FR-COM-15 (Cấu hình và tài liệu)**: Máy chủ chạy được khi thiếu cấu hình Telegram/Firebase; kênh thiếu cấu hình hiển thị "Máy chủ chưa cấu hình". Có tài liệu tiếng Việt hướng dẫn kết nối backend với Firebase và Telegram, kiểm tra bằng Gửi thử (gửi tin thử tới mọi kênh đã liên kết, báo kết quả từng kênh).

#### Nhắc nhở — FR-02 (bổ sung)

- **FR-02-R08**: Trang Cài đặt thông báo chọn kênh cho Nhắc nhở: Push, Telegram, cả hai, hoặc không chọn (chỉ thông báo trong web). Chọn kênh chưa liên kết bị từ chối tại lựa chọn đó. Trang Nhắc nhở hiển thị kênh đang dùng và liên kết tới Cài đặt thông báo.
- **FR-02-R09**: Mỗi lần đến hạn (nhắc + phiên bản lịch) vẫn tạo đúng một thông báo trong web và gửi tối đa một tin qua mỗi kênh đã chọn tại lúc đến hạn (Telegram: một tin; push: một tin tới mỗi trình duyệt đã bật), trong vòng 60 giây sau hạn khi máy chủ hoạt động. Tin gồm tiêu đề nhắc và giờ hạn theo múi giờ gốc; push mở `/tools/reminders/<id>`. Hoàn tất/xóa trước hạn không gửi. Lỗi kênh ngoài không ảnh hưởng thông báo trong web và không thử lại.

#### Thông tin hàng ngày — FR-17

- **FR-17-D01**: Trang Thông tin hàng ngày có URL riêng, yêu cầu đăng nhập, là mục FR-17 trên sidebar/trang chủ/tìm kiếm (nhãn "Yêu cầu đăng nhập"). Mỗi tài khoản có một cài đặt bản tin, mặc định tắt.
- **FR-17-D02 (Nội dung)**: Chọn một hoặc nhiều nhóm: Tin tức, Thời tiết, Lịch, Nhắc nhở/ghi chú hôm nay. Bật bản tin mà không chọn nhóm nào bị từ chối.
- **FR-17-D03 (Lịch gửi)**: Lặp Hằng ngày hoặc chọn các thứ trong tuần (ít nhất một); giờ nhận HH:mm; múi giờ IANA (mặc định múi giờ thiết bị). Hiển thị lần gửi kế tiếp theo giờ địa phương.
- **FR-17-D04 (Kênh)**: Chọn Push, Telegram hoặc cả hai; bật bản tin cần ít nhất một kênh đã liên kết.
- **FR-17-D05 (Gửi theo lịch)**: Tới giờ đã chọn, máy chủ tạo và gửi một bản tin qua các kênh đã chọn trong vòng 60 giây; mỗi lần theo lịch tối đa một lần kể cả khi tác vụ nền chạy lại hay nhiều lần khởi động lại; trễ quá 60 phút thì bỏ lần đó. Giờ không tồn tại do chuyển giờ lấy thời điểm hợp lệ kế tiếp. Tắt bản tin thì không gửi. Không có kênh nào còn liên kết thì bỏ lần gửi.
- **FR-17-D06 (Gửi thử)**: Gửi thử ngay theo cài đặt đã lưu, trả nội dung và kết quả từng kênh, không đổi lịch.
- **FR-17-N01 (Tin tức)**: Ngôn ngữ Tiếng Việt hoặc Tiếng Anh; chọn 1–3 chủ đề trong danh sách cố định (Mới nhất, Thế giới, Kinh doanh, Công nghệ, Khoa học, Sức khỏe, Thể thao, Giải trí). Bản tin có tiêu đề và đường dẫn một bài mới nhất trong các chủ đề đã chọn.
- **FR-17-W01 (Thời tiết)**: Chọn một thành phố trong danh sách cố định; bản tin có trạng thái thời tiết bằng tiếng Việt, nhiệt độ thấp/cao (°C) và khả năng mưa cao nhất trong ngày (%).
- **FR-17-C01 (Lịch)**: Dương lịch (thứ, ngày/tháng/năm); âm lịch Việt Nam (ngày, tháng, có ghi tháng nhuận, năm can chi); can chi ngày và tháng; ngày hoàng đạo/hắc đạo kèm tên thần trực; các giờ hoàng đạo (tên chi và khung giờ); ngũ hành nạp âm của ngày; ngày kỵ: Nguyệt kỵ (âm lịch 5, 14, 23), Tam nương (âm lịch 3, 7, 13, 18, 22, 27).
- **FR-17-T01 (Hôm nay)**: Tiêu đề và giờ hạn của nhắc nhở chưa hoàn tất có hạn trong ngày (theo múi giờ của lịch gửi); tiêu đề ghi chú được tạo/sửa trong ngày. Tối đa 10 mục mỗi loại, ghi số còn lại.
- **FR-17-F01 (Định dạng)**: Bản tin là văn bản thuần tiếng Việt có tiêu đề "Thông tin hàng ngày – <ngày>"; tin Telegram tối đa 4.000 ký tự (cắt gọn nếu dài hơn); push hiện tiêu đề và đoạn tóm tắt ngắn, nhấn mở trang Thông tin hàng ngày. Nguồn lỗi ghi "chưa lấy được" cho phần đó.

#### Quy tắc chung trong phạm vi

- **FR-COM-08 (mở rộng)**: Cài đặt thông báo, liên kết Telegram, trình duyệt push và cài đặt bản tin chỉ chủ sở hữu thao tác được; danh tính lấy từ phiên máy chủ.
- **FR-COM-10/11 (áp dụng)**: Trang mới dùng khung trang chung, có nhãn, lỗi gắn trường, trạng thái đang tải/lỗi có Thử lại, thao tác bằng bàn phím, 360 px không tràn ngang; endpoint mới mô tả trong hợp đồng API chung.

### Key Entities *(include if feature involves data)*

- **Cài đặt thông báo**: chủ sở hữu, kênh cho Nhắc nhở (push có/không, Telegram có/không), cuộc trò chuyện Telegram đã liên kết (nếu có), mã liên kết đang chờ + hạn.
- **Trình duyệt push**: ID, chủ sở hữu, mã nhận push của trình duyệt (duy nhất), thời điểm tạo/cập nhật.
- **Cài đặt bản tin**: chủ sở hữu, bật/tắt, nhóm nội dung, ngôn ngữ + chủ đề tin, thành phố, các thứ trong tuần, giờ nhận, múi giờ, kênh (push/Telegram), lần gửi kế tiếp (UTC), lần gửi gần nhất.
- **Thông báo (005, bổ sung)**: trạng thái chờ gửi kênh ngoài để mỗi lần đến hạn chỉ gửi ra ngoài một lần.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001 — FR-02-R08/R09**: Với kênh "cả hai", nhắc đến hạn khi web đóng sinh đúng 1 thông báo trong web, 1 tin Telegram và 1 push mỗi trình duyệt đã bật; chạy lại tác vụ nền 3 lần vẫn vậy; nhắc hoàn tất/xóa trước hạn sinh 0 tin ở mọi kênh.
- **SC-002 — FR-COM-12/13**: Liên kết Telegram bằng mã thành công trong 1 lần thử; mã hết hạn/đã dùng bị từ chối 100%; sau đăng xuất hoặc tắt push, trình duyệt đó nhận 0 push của tài khoản cũ.
- **SC-003 — FR-17-D05**: Trong kiểm thử với đồng hồ giả, lịch Thứ 2–Thứ 6 07:00 gửi đúng 5 bản tin trong 7 ngày; trễ 30 phút gửi bù 1, trễ 90 phút gửi 0; chạy lại tác vụ nền không tăng số bản tin.
- **SC-004 — FR-17-C01**: Thông tin lịch khớp ít nhất 5 ngày đối chiếu (gồm Tết Bính Ngọ 17/02/2026, một ngày trong tháng nhuận) với lịch vạn niên phổ biến.
- **SC-005 — FR-COM-14/15**: Máy chủ khởi động khi thiếu cấu hình kênh; log của các kịch bản kiểm thử không chứa token, mã liên kết hay nội dung tin; tài liệu cài đặt cho phép người triển khai nhận tin thử trên cả hai kênh.
- **SC-006 — FR-COM-08/10**: Kiểm thử hai tài khoản chứng minh B không đọc/sửa được cài đặt, liên kết hay trình duyệt push của A; trang mới thao tác được bằng bàn phím và không tràn ngang ở 360 px.

## Assumptions

- Feature gồm FR-17 (đợt 5) và kênh push FCM/Telegram cho FR-02. Thông báo trong web (feature 005) giữ nguyên và luôn bật. Email, SMS, âm thanh khi đóng web ngoài phạm vi.
- Trang Cài đặt thông báo không phải công cụ trong danh mục (sidebar giữ 17 mục theo FR-01-N01); mở từ vùng tài khoản ở header, trang Nhắc nhở và trang Thông tin hàng ngày. Sau feature: 17 mục hoạt động, 0 mục popup. Tên mục FR-17 đổi thành "Thông tin hàng ngày" vì gửi qua Telegram và/hoặc push.
- Một máy chủ chạy tác vụ nền (triển khai một instance). Bot Telegram nhận lệnh bằng cách hỏi máy chủ Telegram định kỳ nên không cần địa chỉ công khai; webhook ngoài phạm vi.
- Nguồn tin (RSS VnExpress, BBC News) và thời tiết (dịch vụ công khai không cần khóa) có thể thay đổi; địa chỉ nguồn nằm trong cấu hình máy chủ. Danh sách chủ đề và thành phố cố định trong đợt này.
- Push trên web cần HTTPS (trừ localhost) và trình duyệt hỗ trợ service worker; iOS Safari chỉ hỗ trợ khi website được thêm vào màn hình chính — ghi trong tài liệu, không xử lý riêng.
- Lịch âm theo thuật toán thiên văn phổ biến cho Việt Nam (múi giờ UTC+7) trong khoảng năm 1900–2100; thông tin hoàng đạo/hắc đạo, nạp âm, ngày kỵ theo quy tắc dân gian phổ biến, chỉ để tham khảo.
- Không lưu lịch sử bản tin đã gửi; chỉ lưu lần gửi gần nhất.
