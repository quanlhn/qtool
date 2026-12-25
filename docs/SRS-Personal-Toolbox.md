# SRS | Personal Toolbox
Bản 0.3 • 08/12/2026 • Đặc tả để duyệt và chia tính năng trong Spec Kit

## 1. Mục tiêu và phạm vi

Một lập trình viên có thể mở một URL để tìm icon theo tên, chỉnh SVG, lấy HTML/CSS hoặc chạy phép chuyển đổi mà không cần cài công cụ riêng. Cùng website đó, người dùng đăng nhập có thể quản lý ghi chú, lịch nhắc và bộ SVG của mình trên nhiều thiết bị.

Trang chủ chia công cụ thành năm nhóm: Thiết kế, Lập trình, Thời gian, Văn phòng và Cá nhân. Mỗi công cụ có URL trực tiếp, tên, mô tả một dòng và từ khóa tìm kiếm. Khi thêm công cụ, người phát triển đăng ký các thuộc tính này cùng nhóm, quyền truy cập và trang xử lý. Trang chủ và kết quả tìm kiếm cùng đọc danh mục đó.

## 2. Quyền truy cập và lưu trữ

| Thao tác | Khách | Người đã đăng nhập | Khi mở lại |
|---|---|---|---|
| Dùng các tiện ích tính toán, tra cứu, thử regex, xem mẫu và sửa SVG | Có | Có | Không cần lưu nội dung nhập |
| Nhập và tìm SVG cục bộ | Có | Có | Khôi phục trên cùng trình duyệt nếu bộ nhớ còn |
| Lưu bộ SVG vào tài khoản | Mời đăng nhập, giữ nguyên bộ đang mở | Có, sau khi chọn Lưu | Mở được trên thiết bị khác |
| Ghi chú, nhắc nhở | Chuyển đến đăng nhập và nhớ URL đích | Chỉ truy cập dữ liệu của mình | Đồng bộ theo tài khoản |

**Quy ước bản đầu:** đăng ký bằng username và mật khẩu (chốt 08/12/2026, feature005; không lưu email). Nhắc nhở dùng hộp thông báo trong web (chốt 08/12/2026); từ đợt5 (feature006) thêm push FCM và Telegram do người dùng chọn một hoặc cả hai, hộp thông báo trong web vẫn luôn bật. Báo thức phát tín hiệu trên thiết bị đang mở trang. Editor sửa thuộc tính cơ bản. Các quy ước này có thể duyệt riêng khi lập spec từng tính năng.

## 3. Yêu cầu và tiêu chí nghiệm thu

### FR-01 · Trang chủ và tài khoản

**Sidebar đầy đủ — yêu cầu 08/12/2026, FR-01-N01–N06:** sidebar hiển thị đúng 31 mục tương ứng FR-01–FR-31 theo 5 nhóm dưới đây (17 mục/4 nhóm trước đợt 6, 29 mục trước đợt 7). FR-01 là mục Trang chủ, phần tài khoản vẫn theo đợt riêng; FR-04 là một mục Bấm giờ và báo thức. Không thêm mục Trang chủ thứ hai.

| Nhóm | Chức năng theo thứ tự |
|---|---|
| Thiết kế | Thư viện SVG (FR-06), Chỉnh SVG đơn giản (FR-07), Mẫu HTML/CSS (FR-08), Màu sắc (FR-23), Gradient và bóng đổ (FR-24), Nén và đổi cỡ ảnh (FR-25) |
| Lập trình | Ký tự HTML (FR-09), Thư viện regex (FR-10), Regex tester (FR-11), Ảnh sang Base64 (FR-13), Sinh địa chỉ mẫu (FR-14), Máy tính (FR-15), JSON (FR-18), Giải mã JWT (FR-19), Mã hóa văn bản (FR-20), So sánh văn bản (FR-21), Giải thích cron (FR-22) |
| Thời gian | Bấm giờ và báo thức (FR-04), Tra epoch (FR-12), Tính ngày (FR-16), Lịch âm dương (FR-31) |
| Văn phòng | Xử lý văn bản (FR-26), Đọc số tiền thành chữ (FR-27), CSV và JSON (FR-28), Ngày làm việc (FR-29), Mã QR (FR-30) |
| Cá nhân | Trang chủ (FR-01), Nhắc nhở (FR-02), Ghi chú (FR-03), BMI (FR-05), Thông tin hàng ngày (FR-17) |

Mục có trang hoạt động là liên kết đúng URL và đánh dấu trang hiện tại; khi thêm trang phải cập nhật trạng thái sidebar cùng thay đổi. Mục chưa phát triển có nhãn và thao tác mở popup “<Tên chức năng> chưa được phát triển”, không chuyển trang/đăng nhập, không đổi URL, lịch sử, mục đang chọn hoặc mất nháp. Popup có Đóng/Escape, giữ focus bên trong và trả focus về mục gọi sau khi đóng. Tên/nhóm/quyền/trạng thái nhất quán với danh mục chung; mục chưa có nếu xuất hiện ở trang chủ/tìm kiếm cũng mở popup thay vì liên kết giả.

Sidebar thu gọn vẫn có tên truy cập/nhóm/trạng thái; menu dài cuộn được tới mục cuối. Nghiệm thu: Tab/Enter mở Thư viện SVG tới `/tools/svg-library`, reload vẫn đánh dấu đúng mục; chọn Nhắc nhở chưa có khi editor đang có nháp chỉ mở popup, đóng popup giữ nguyên nháp và URL. Sau đợt FR-07–FR-11 có7 mục hoạt động (FR-01 công khai, FR-06–FR-11) và10 mục popup; điều này không có nghĩa tài khoản đã phát triển.

Sau đợt3 (feature004: FR-04, FR-05, FR-12–FR-16) có14 mục hoạt động và3 mục popup (Nhắc nhở FR-02, Ghi chú FR-03, Telegram FR-17); trang chủ/tìm kiếm liệt kê14 mục hoạt động. Sau đợt4 (feature005) có16 mục hoạt động (Nhắc nhở, Ghi chú có nhãn Yêu cầu đăng nhập) và1 mục popup (Telegram FR-17). Sau đợt5 (feature006) có17 mục hoạt động, 0 mục popup; FR-17 đổi tên thành “Thông tin hàng ngày”, có nhãn Yêu cầu đăng nhập. Trang Cài đặt thông báo không phải mục sidebar (mở từ vùng tài khoản ở header, trang Nhắc nhở và Thông tin hàng ngày).

Sau đợt 6 (feature007: FR-18–FR-29) có 29 mục hoạt động, 0 mục popup và thêm nhóm Văn phòng. Sau đợt 7 (feature008: FR-30, FR-31) có 31 mục.

**Trang chủ và menu — đợt 7, 25/12/2026 (feature008):**

- FR-01-H01: Trang chủ là mục lục theo nhóm, mỗi công cụ một dòng gồm biểu tượng, tên và một câu ngắn (15–48 ký tự) nói công cụ làm gì; công cụ cần đăng nhập có biểu tượng khóa kèm tên truy cập. Trang chủ không nằm trong mục lục của chính nó.
- FR-01-H02: phía trên mục lục có “Đã ghim” và “Vừa dùng”. Ghim và bỏ ghim bằng nút cạnh tiêu đề trang công cụ. Chỉ lưu mã công cụ trong trình duyệt này, không lưu nội dung đã nhập.
- FR-01-N10: sidebar đặt Trang chủ phía trên các nhóm; mặc định chỉ mở nhóm của công cụ đang xem, các nhóm khác theo lựa chọn gần nhất của người dùng. Dạng thu gọn hiện mọi biểu tượng.
- FR-01-N11: tới 600 px sidebar là ngăn kéo phủ lên nội dung, mặc định đóng, mở bằng nút Menu; đóng bằng Escape, bấm ra ngoài hoặc chọn một mục. Khi mở, nội dung phía sau không nhận focus; đóng thì focus về nút Menu.
- FR-01-N12: Ctrl+K (⌘K) đưa con trỏ vào ô tìm; ↑/↓ chọn, Enter mở, Escape đóng. Tên bắt đầu bằng từ đã gõ đứng trước, rồi tên có chứa, rồi từ khóa.


**Sidebar dài — đợt 6, FR-01-N08/N09:** N08: tiêu đề mỗi nhóm là nút gập/mở có số mục, dùng được bằng chuột, Enter và Space, báo trạng thái bằng `aria-expanded`; lựa chọn được nhớ trên thiết bị. Mở một công cụ thì nhóm chứa nó tự mở và mục đang chọn được cuộn vào vùng nhìn thấy. N09: ở chiều rộng tới 600 px sidebar bắt đầu ở dạng đóng và đóng lại sau khi chọn mục, để nội dung không bị che; mọi biểu tượng có tên truy cập và tooltip (chi tiết từ đợt 7: N11). Nghiệm thu: gập nhóm Lập trình, tải lại trang vẫn gập; mở `/tools/regex-tester` thì nhóm này mở và mục Regex tester được đánh dấu.

Trong feature003, trang chủ/tìm kiếm chỉ liệt kê7 mục có trang hoạt động từ cùng danh mục; cả17 mục vẫn xuất hiện ở sidebar. Quy tắc popup áp dụng cho mọi mục chưa phát triển được hiển thị, không tạo liên kết giả.

**Làm rõ thao tác chuột/bàn phím — FR-01-N03/N05:** mỗi mục sidebar đang hoạt động mở được bằng click chuột hoặc bằng bàn phím (Tab để đưa focus tới mục, Enter để mở). Kiểm tra riêng cả hai cách ở sidebar mở rộng và thu gọn, cùng đến đúng URL/đánh dấu mục hiện tại; hỗ trợ bàn phím không thay thế thao tác chuột. Mục chưa phát triển mở cùng popup bằng click chuột hoặc Enter/Space, không chuyển trang.

**Ô kết quả dài — đợt 6, FR-18, FR-20, FR-21, FR-28:** ô kết quả dùng chung chỉ hiển thị tối đa 2.000 dòng hoặc 100.000 ký tự đầu và ghi rõ là bản xem trước; Sao chép và Tải về toàn bộ luôn lấy đủ nội dung.

**Vị trí tìm chức năng — FR-01-N07:** ô tìm nằm bên phải header chung trên mọi trang; tìm tên/từ khóa không dấu và chỉ trả công cụ đã có trang. Gõ không tự điều hướng; chọn kết quả bằng click chuột hoặc bàn phím mới mở trang và vẫn cảnh báo rời nháp nếu cần. Có nhãn, không khớp/xóa tìm kiếm/focus rõ; query không nằm trong URL/log. Ở360px ô tìm nằm hàng thứ hai của header, rộng hết chiều ngang, không chỉ thay bằng icon, không tràn ngang. Không nhân đôi ô tìm chức năng trong phần nội dung Trang chủ; bộ lọc riêng của từng công cụ vẫn độc lập. Nghiệm thu: thử tìm từ cả7 trang hoạt động, desktop/360px, nhập không mất trang/nháp và chọn kết quả mở đúng công cụ.

Tìm theo tên hoặc từ khóa, không phân biệt hoa thường và dấu tiếng Việt. Trạng thái rỗng cho phép xóa bộ lọc. Hiển thị nhãn yêu cầu đăng nhập trên Ghi chú và Nhắc nhở. Hỗ trợ đăng ký, đăng nhập, đăng xuất và báo lỗi khi thông tin không hợp lệ. Sau đăng xuất phải xóa dữ liệu riêng khỏi giao diện và cache phiên.

**Nghiệm thu:** khách mở URL Ghi chú, đăng nhập thành công và quay về đúng URL. Tài khoản B mở URL chi tiết của A không nhận được nội dung, kể cả gọi API trực tiếp.

**Tài khoản đợt4 — chốt 08/12/2026, FR-01-A01–A09 (feature005):** username3–32 ký tự a–z/số/`.`/`_`/`-`, đưa về chữ thường, duy nhất; mật khẩu8–72 byte, không cắt/bỏ khoảng trắng. Đăng ký vào thẳng phiên; phiên một tháng lịch UTC, tải lại không kéo dài, khôi phục từ máy chủ kể cả khi xóa localStorage. Sai đăng nhập trả một thông báo chung. Trang riêng chờ kiểm tra phiên, nhớ URL nội bộ đích. Đăng xuất qua máy chủ, có bảo vệ CSRF, xóa dữ liệu riêng khỏi giao diện. Chưa có khôi phục mật khẩu (không có email), đổi mật khẩu hay xóa tài khoản trong đợt này.

### FR-02 · Nhắc nhở

Nhập tiêu đề bắt buộc, nội dung tùy chọn, ngày giờ tương lai và múi giờ. Cho phép xem danh sách theo hạn, sửa hạn, đánh dấu hoàn tất và xóa. Máy chủ lưu thời điểm UTC cùng múi giờ gốc và tạo một thông báo cho mỗi lần đến hạn. Nhắc đã hoàn tất hoặc bị xóa trước hạn không được phát. Khi sửa hạn, lịch mới thay thế lịch cũ.

**Nghiệm thu:** đặt lịch 09:00, đóng web lúc 08:55, mở lại 09:10 thấy một thông báo đến hạn. Tải lại và chạy lại tác vụ nền không sinh thông báo trùng. Âm thanh khi đóng web hoặc gửi qua email là quyết định kênh bổ sung; Telegram/push theo FR-02-R08–R09.

**Phạm vi đợt4 — chốt 08/12/2026, FR-02-R01–R07 (feature005):** tối đa1.000 nhắc mỗi tài khoản, danh sách tách phần Hoàn tất; tiêu đề1–200 ký tự, nội dung tối đa2.000; ngày giờ phải ở tương lai và tồn tại trong múi giờ IANA đã chọn (mặc định múi giờ thiết bị). Thông báo trong web: tạo chậm nhất60 giây sau hạn khi máy chủ chạy, duy nhất theo nhắc + phiên bản lịch; hộp thông báo ở header cập nhật trong60 giây khi trang mở, hiển thị50 thông báo mới nhất, đánh dấu đã đọc. Xóa nhắc xóa thông báo của nó. Push khi web đóng: xem FR-02-R08–R09.

**Nhập hạn — đợt 7, FR-02-R10:** ngày (DD/MM/YYYY, có lịch chọn) và giờ (HH:mm, có gợi ý từng nửa giờ) là hai ô riêng, tuần bắt đầu từ Thứ Hai, lịch nằm trọn màn hình 360 px. Danh sách múi giờ đặt Việt Nam đầu tiên và coi tên cũ `Asia/Saigon` là `Asia/Ho_Chi_Minh`; sửa nhắc nhở luôn hiện đúng múi giờ đã lưu. FR-04 và FR-17 dùng cùng ô giờ.

**Kênh khi web đóng — chốt 08/12/2026, FR-02-R08–R09 (feature006):** Cài đặt thông báo chọn kênh cho Nhắc nhở: Push, Telegram, cả hai hoặc không (chỉ trong web); kênh chưa liên kết bị từ chối. Mỗi lần đến hạn vẫn tạo đúng một thông báo trong web và gửi tối đa một tin mỗi kênh đã chọn (push: mỗi trình duyệt đã bật) trong60 giây, gồm tiêu đề và giờ hạn theo múi giờ gốc; push mở `/tools/reminders/<id>`; khi có tab web đang hiển thị chỉ cập nhật hộp thông báo, không hiện thông báo hệ điều hành trùng. Hoàn tất/xóa trước hạn không gửi; lỗi kênh ngoài không thử lại, không ảnh hưởng thông báo trong web. Nghiệm thu: kênh “cả hai”, đóng web qua giờ hạn → 1 thông báo web, 1 tin Telegram, 1 push mỗi trình duyệt; chạy lại tác vụ nền không gửi lại.

### FR-03 · Ghi chú

Danh sách hiển thị tiêu đề và lần sửa cuối, mới nhất lên đầu. Cho phép tạo, xem, tìm theo tiêu đề/nội dung, sửa và xóa có xác nhận. Bản đầu dùng văn bản thuần, tiêu đề bắt buộc. Nút Lưu chỉ báo thành công sau phản hồi máy chủ. Lưu lỗi giữ nguyên bản đang soạn. Rời trang có thay đổi chưa lưu phải cho phép quay lại.

**Nghiệm thu:** sửa một ghi chú trên hai tab. Nếu tab thứ nhất đã lưu, tab thứ hai phải báo xung đột và giữ bản nháp để người dùng đối chiếu.

**Phạm vi đợt4 — chốt 08/12/2026, FR-03-G01–G06 (feature005):** tối đa2.000 ghi chú mỗi tài khoản; tiêu đề1–200 ký tự, nội dung tối đa100.000 ký tự; tìm không dấu/hoa thường, nguyên văn, thực hiện ở máy chủ. Xung đột giữ nháp, hiển thị bản máy chủ, cho chép bản máy chủ hoặc ghi đè có chủ ý. Danh sách hiển thị dạng thẻ (tối đa 4 cột): tiêu đề một dòng có dấu “…”, thời gian sửa, tối đa 6 dòng đầu nội dung (máy chủ trả 500 ký tự đầu), nội dung dài có nút “Xem thêm”; tạo mới và sửa mở trong hộp thoại, đóng khi có thay đổi chưa lưu phải xác nhận; URL `/tools/notes/:id` vẫn mở trang sửa.

### FR-04 · Bấm giờ và báo thức

Bấm giờ có Bắt đầu, Tạm dừng, Tiếp tục và Đặt lại. Thời lượng được tính từ các mốc thời gian. Báo thức cho chọn giờ địa phương, hiển thị ngày giờ sẽ reo, bật/tắt và dừng chuông. Nếu giờ đã qua, đề xuất ngày kế tiếp. Thể hiện rõ cần giữ trang mở và cho thử âm thanh. Khi trình duyệt chặn tiếng, vẫn hiển thị tín hiệu trực quan.

**Nghiệm thu:** chạy 10 giây, dừng 5 giây, tiếp tục 3 giây thì kết quả xấp xỉ 13 giây. Chuyển tab rồi quay lại phải thấy thời lượng thực. Với báo thức đã qua khi máy ngủ, hiển thị trạng thái bỏ lỡ khi trang hoạt động lại.

**Phạm vi bản đầu — chốt 08/12/2026, FR-04-W01–W06:** thời lượng hiển thị tới phần mười giây, sai lệch ví dụ 13 giây không quá 0,2 giây. Một báo thức, không lặp, theo giờ địa phương; giờ trùng phút hiện tại coi là đã qua. Phát hiện muộn quá 60 giây so với giờ reo thì hiển thị bỏ lỡ, không reo muộn. Trạng thái không lưu qua reload; rời trang khi đồng hồ chạy hoặc báo thức bật có cảnh báo ở lại.

### FR-05 · BMI

Nhập cân nặng kg và chiều cao cm, cả hai phải là số dương. Hiển thị đơn vị cạnh ô nhập, kết quả làm tròn một chữ số thập phân. Công thức: kg / (cm / 100)². Chỉ hiển thị chỉ số.

**Nghiệm thu:** 65 kg và 170 cm cho 22,5. Chiều cao bằng 0 phải báo lỗi tại ô và xóa kết quả cũ.

FR-05-B01–B03: nhận dấu phẩy hoặc dấu chấm thập phân, làm tròn nửa lên, hiển thị số kiểu tiếng Việt; chỉ có kết quả khi cả hai ô hợp lệ.

FR-05-B04 (đợt 7): chiều cao từ 0,5 đến dưới 3 được hỏi có phải mét không, kèm nút đổi sang cm, và chưa hiện chỉ số; chiều cao ngoài 50–250 cm có lời nhắc kiểm tra đơn vị nhưng vẫn tính.

### FR-06 · Thư viện SVG

Chọn nhiều tệp hoặc kéo thả vào bộ sưu tập. Mỗi mục có ID riêng, tên gốc, hình xem trước và kích thước. Hiển thị tiến độ và tổng số thành công/lỗi sau khi nhập. Hai tệp cùng tên được giữ riêng. Tệp hỏng báo lỗi theo tên, các tệp hợp lệ trong phạm vi hỗ trợ vẫn được thêm. Cho đổi tên bộ, bỏ từng mục, tìm theo một phần tên không phân biệt hoa thường và mở mục trong editor.

**Kết nối editor — FR-06-E01–E03:** dưới mỗi card có nút Chỉnh sửa với tên truy cập gồm tên tệp, chọn nguồn bằng ID. Mở editor với đúng SVG đã chọn làm tài liệu ban đầu; URL chỉ mang ID cục bộ, không chứa nội dung SVG. Reload mở lại nguồn nếu còn; thiếu nguồn/lỗi đọc có thông báo riêng, không tự lấy SVG khác. Chỉ đọc đầy đủ mục được chọn sau thao tác này. Nghiệm thu: hai arrow.svg khác ID/hình đều mở đúng bản tương ứng; lưu bản chỉnh tạo ID mới, giữ nguyên nguồn và quy tắc lưu nguyên tử hiện có.

**Phạm vi nhập cục bộ bản đầu — chốt 08/12/2026:** dùng profile SVG tĩnh v1: hình/path, nhóm, thuộc tính transform, defs/symbol/use, gradient/pattern, clipping/masking, text/filter tĩnh và kiểu tĩnh nằm trong tập hỗ trợ. Use an toàn chỉ được tham chiếu fragment tồn tại trong cùng tệp, không có chu trình; tham chiếu ngoài hoặc chu trình bị từ chối trước preview/lưu. Chi tiết profile được đối chiếu tại specs/002-local-svg-library/spec.md và contracts/svg-safety.md của feature. SVG an toàn ngoài profile, như CSS transform hoặc PNG nhúng, báo “chưa hỗ trợ”, phân biệt với tệp không hợp lệ và SVG không an toàn; mọi tệp bị từ chối đều không preview/lưu. Script, sự kiện và tài nguyên ngoài luôn bị từ chối trước preview/lưu, ưu tiên lý do nguy hiểm khi đồng thời ngoài profile. Tệp được chấp nhận giữ nguyên byte, không tự sửa để ép vào profile. Phạm vi này áp dụng luồng nhập cục bộ đầu tiên, không tự quyết định phạm vi editor/đồng bộ ở spec sau.

Khi mở lại bộ, ưu tiên tải chỉ mục tên và ảnh thu nhỏ trong vùng nhìn thấy. Chỉ đọc SVG đầy đủ khi xem chi tiết, sửa hoặc tải xuống. Nếu hết dung lượng cục bộ, báo rõ mục nào chưa lưu. Chọn Lưu vào tài khoản phải giữ bộ cục bộ đến khi máy chủ xác nhận thành công. Thử lại sau mất kết nối phải tiếp tục hoặc tái sử dụng mục đã nhận.

**Lưu vào tài khoản đợt4 — chốt 08/12/2026, FR-06-S01–S07 (feature005):** chỉ gửi khi người dùng chọn Lưu; mục nhận diện theo ID, gửi lại an toàn, thử lại bỏ qua mục đã nhận đúng byte; bộ tài khoản chỉ đổi tập mục khi xác nhận lần lưu và khớp bộ cục bộ sau lần lưu thành công. Thiết bị khác mở bộ ở chế độ xem: tên, lưới, xem trước sau kiểm tra an toàn, lọc tên, tải đúng byte gốc; dữ liệu chỉ trong bộ nhớ trang, không ghi kho cục bộ, xóa khi đăng xuất. Chỉnh sửa/chép bộ tài khoản về cục bộ ngoài phạm vi đợt4.

**Nghiệm thu:** nhập 500 icon có hai tệp tên giống nhau và thêm một tệp lỗi. Lưới có 500 mục, một lỗi có tên, tìm được cả hai mục trùng tên. Mở lại trang và tìm kiếm trước khi cuộn xuống cuối. Sau khi lưu vào tài khoản, thiết bị khác mở được đúng bộ; đăng xuất trên máy dùng chung không để lộ bản đã đồng bộ.

**Nghiệm thu profile nhập cục bộ:** bộ 500 icon dùng các SVG trong profile v1. SVG dùng thuộc tính transform, gradient nội bộ hoặc defs/symbol/use tham chiếu fragment tồn tại và không có chu trình vẫn nhập được, giữ nguyên bytes gốc; use tham chiếu ngoài, thiếu đích hoặc có chu trình báo “không an toàn”. SVG chỉ có CSS transform hoặc PNG nhúng ngoài profile báo “chưa hỗ trợ”; tệp ngoài profile kèm script báo “không an toàn”. Các trường hợp từ chối không preview/lưu, không làm mất kết quả hợp lệ của tệp khác.

**Mốc dùng thử cục bộ đầu tiên — chốt 08/12/2026:** phải có đủ nhập/lưu/preview, lọc tên, khôi phục bộ sau reload và tìm lại icon, gồm hoạt động offline sau khi công cụ đã tải cùng bằng chứng hiệu năng500 icon theo mục 5. Chỉ xong phần nhập chưa hoàn thành mốc dùng thử. Danh mục công khai ở trang chủ, đổi tên bộ và bỏ từng mục vẫn thuộc phạm vi feature đầy đủ; các phần tài khoản/cloud/editor giữ theo đợt/spec tương ứng.

### FR-07 · Chỉnh SVG đơn giản

Mở từ máy hoặc thư viện. Chọn phần tử hình học hỗ trợ, đổi fill, stroke, độ dày nét; đổi kích thước toàn ảnh với tùy chọn khóa tỷ lệ. Có preview, hoàn tác, tải SVG kết quả và lưu thành mục mới trong bộ. Đối với gradient hoặc thuộc tính chưa hỗ trợ, giữ nguyên khi người dùng chỉnh thuộc tính khác. Chỉ nhận SVG tĩnh an toàn; từ chối nội dung thực thi và tài nguyên ngoài trước khi preview hoặc lưu.

**Nghiệm thu:** đổi màu một path trong icon hai màu; path còn lại giữ nguyên. Hoàn tác khôi phục màu. Tệp xuất mở lại cho cùng kết quả. Bản gốc trong thư viện còn nguyên.

**Phạm vi editor đợt đầu — FR-07-E01–E09:** mở SVG tĩnh v1 đã chốt cho thư viện; chỉ chỉnh trực tiếp path/rect/circle/ellipse/line/polyline/polygon qua danh sách phần tử có nhãn. Fill/stroke hỗ trợ màu đơn/none; nét không âm, kích thước dương nhập theo px, khóa tỷ lệ bật ban đầu. Cấu trúc an toàn khác được giữ/preview, không tự sửa gradient, transform, text, filter hoặc nội dung symbol/use để ép vào phần chỉnh. Đổi một thuộc tính phải giữ ý nghĩa các thuộc tính khác; bản nguồn giữ nguyên bytes. Có hoàn tác lần lượt tới trạng thái ban đầu, chưa yêu cầu redo. Tệp lỗi/không an toàn/chưa hỗ trợ được phân biệt trước preview/lưu. Lưu thành mục mới là cục bộ, lỗi giữ bản chỉnh/cho thử lại; có cảnh báo rời tài liệu chưa xuất/lưu, không hứa khôi phục nháp qua reload. Nghiệm thu bổ sung: ảnh200×100 đổi rộng400 khi khóa cho cao200; bỏ khóa đặt400×150; đổi nét của hình có gradient không làm mất gradient; abort lưu không sinh mục thiếu original/preview.

### FR-08 · Mẫu HTML/CSS

Danh mục ban đầu có Button, Input và Table. Mỗi mẫu có biến thể, preview và hai vùng mã có nút sao chép riêng. Button có primary/outline/disabled. Input có mặc định, lỗi và disabled. Table có bảng cơ bản, tiêu đề nhóm dùng colspan và ô dữ liệu gộp dọc dùng rowspan. Bản đầu cung cấp mẫu gộp có sẵn. Mã xuất dùng HTML/CSS thuần, selector giới hạn trong lớp của mẫu.

**Nghiệm thu:** chọn bảng có tiêu đề gộp hai cột, sao chép HTML và CSS sang trang HTML trống. Số hàng, vị trí ô gộp và kiểu hiển thị phải khớp preview. Khi clipboard bị chặn, cho chọn mã thủ công.

Phạm vi nghiệm thu đầu gồm9 biến thể:3 Button,3 Input,3 Table (cơ bản, colspan2 ở tiêu đề, rowspan2 ở dữ liệu). Copy từng vùng chỉ báo thành công khi thực hiện được; lỗi giữ mã/có chọn bằng tay. Không có trình thiết kế bảng tự do (FR-08-T01–T03).

### FR-09 · Ký tự HTML

Mỗi dòng có hình hiển thị, tên/mô tả, entity có tên khi có và mã số thập phân. Tìm theo ký tự, tên hoặc mã. Ký tự vô hình có nhãn giải thích.

**Nghiệm thu:** tìm “nbsp” thấy khoảng trắng không ngắt dòng, mã &#160; và nút copy entity. Dán vào trình soạn mã phải nhận đúng chuỗi sáu ký tự `&nbsp;`.

Bộ đầu có ít nhất nbsp, amp, lt, gt, quot, apos, copy, reg, trade, euro, hellip, ndash, mdash, bull, times, divide; tìm tên không phân biệt hoa thường, tìm được ký tự/mã như160 hoặc `&#160;`. Copy entity có tên/mã số là thao tác riêng, trả chuỗi nguồn chưa giải mã; có fallback chọn thủ công khi copy bị chặn (FR-09-H01–H03).

FR-09-H04–H06 (đợt 7): bảng một dòng mỗi ký tự, có thêm mũi tên, dấu độ, ₫ (không có tên trong HTML nên chỉ có mã số) và các dấu thường dùng; tìm không dấu; gõ một dấu đơn lẻ như `&` chỉ ra đúng ký tự đó. Nghiệm thu: “ban quyen” ra ©, “mũi tên” ra 5 mũi tên.

### FR-10 · Thư viện regex

Mỗi mẫu có mục đích, pattern, flags, ví dụ khớp/không khớp, phạm vi áp dụng, Copy và Thử ngay. Danh mục đầu gồm mã hex màu, IPv4, chuỗi số và định dạng ngày. Mẫu kiểm tra định dạng ngày cần nói rõ phạm vi kiểm tra ngày hợp lệ.

**Nghiệm thu:** từ mẫu màu hex, bấm Thử ngay mở tester với đúng pattern, flags và văn bản mẫu. Màu #12abEF khớp; #12xzEF không khớp.

Phạm vi mẫu đầu (FR-10-R01–R03): hex nhận `#` +3/6 chữ số hex; IPv4 gồm4 số0–255, không cho số0 đứng đầu số nhiều chữ số; chuỗi số là1 hay nhiều chữ số0–9 không dấu/thập phân; ngày chỉ kiểm tra DD/MM/YYYY với ngày01–31/tháng01–12/năm4 chữ số, không xác nhận ngày lịch/năm nhuận (31/02/2026 có thể khớp cấu trúc). Mặc định khớp toàn chuỗi, không flags. Thử ngay chuyển nguyên pattern/flags/ví dụ đúng; nếu tester có nháp trong phiên thì cho chọn giữ hoặc thay trước khi mất nội dung.

### FR-11 · Regex tester

Dùng cú pháp JavaScript. Nhập pattern, flags và văn bản vào ba trường riêng; hiển thị số kết quả, vị trí bắt đầu/kết thúc và capture groups. Theo cờ g để trả một hoặc nhiều kết quả. Vị trí tính từ 0, điểm cuối không gồm trong match. Hiển thị lỗi cú pháp và trạng thái không khớp riêng. Chạy trong worker có thể hủy khi quá thời gian.

**Nghiệm thu:** pattern (ab), cờ g, text “ab ab” trả hai khoảng [0,2) và [3,5), mỗi kết quả có nhóm 1 bằng “ab”. Match độ dài 0 không gây vòng lặp. Pattern sai báo lỗi mà vẫn giữ text.

Quy tắc bổ sung (FR-11-X01–X04): pattern nhập không có dấu `/` bao ngoài; vị trí theo đơn vị JavaScript UTF-16. Capture groups có số/tên khi có, phân biệt group không tham gia với chuỗi rỗng. Có Chạy/Dừng; ngân sách thực thi mặc định1 giây, quá hạn hủy và có trạng thái trong2 giây từ Chạy ở môi trường nghiệm thu, giữ đầu vào và cho chạy lại. Chạy mới/sửa đầu vào/rời trang không được nhận kết quả cũ như của đầu vào mới; kết quả bị hủy không coi là đầy đủ. Nghiệm thu thêm: `(?:)`/g trên `ab` cho3 match [0,0),[1,1),[2,2); flags sai báo gần trường, không xóa text; sau quá hạn vẫn chạy biểu thức hợp lệ tiếp theo. Nội dung/pattern/text không nằm trong URL, network hoặc log.

FR-11-X05–X08 (đợt 7):

- X05: flags là các ô chọn g, i, m, s, u, v, y kèm nghĩa; u và v cùng lúc báo lỗi gần nhóm này. Mỗi nhóm bắt chỉ ghi một lần, kèm tên nếu có.
- X06: pattern sai hiện lời giải thích tiếng Việt cho lỗi thường gặp và nguyên văn lý do của trình duyệt.
- X07: chỗ khớp được tô sáng trong văn bản (20.000 ký tự đầu), hai kết quả liền nhau khác màu và có gạch chân.
- X08: có thể bật Thay thế với `$1`, `$<tên>`, `$&` và sao chép văn bản sau khi thay; để trống là xóa chỗ khớp. “Thử ngay” ở Thư viện regex chạy luôn.

Nghiệm thu: `(?<ngay>\d{2})/(\d{2})`, thay bằng `$2-$<ngay>`, văn bản `24/12` cho `12-24`. Pattern `[` nói thiếu dấu `]`.

Điều kiện offline của tester là trang và tài nguyên xử lý cần thiết đã tải/còn trên thiết bị; không hứa lần chạy đầu offline khi tài nguyên xử lý chưa có. Đây là xử lý cục bộ, không chuyển biểu thức sang máy chủ khi mất mạng.

### FR-12 · Tra epoch

Nhập số nguyên có thể âm, có ba chế độ Tự động/Giây/Mili giây. Tự động dùng quy tắc hiển thị công khai: 10 chữ số trị tuyệt đối gợi ý giây, 13 gợi ý ms; độ dài khác hiển thị cả hai cách hiểu hợp lệ để chọn. Số 0 cho cùng một thời điểm. Luôn cho đổi đơn vị vì số chữ số chỉ là suy đoán. Xuất ISO UTC và thời gian theo múi giờ hiển thị, kèm tên múi giờ.

**Nghiệm thu:** 1700000000 và 1700000000000 tự nhận hai đơn vị khác nhau, cùng trả 2023-11-14T22:13:20.000Z. Với -1 cho chọn giây hoặc ms và thấy kết quả trước 1970. Báo lỗi nếu vượt phạm vi ngày hỗ trợ.

FR-12-P01–P05: phạm vi hỗ trợ ±8.640.000.000.000.000 ms quanh 1970-01-01T00:00:00Z (±100 triệu ngày). Số 0 ở đầu không tính khi đoán đơn vị. Múi giờ hiển thị là múi giờ của thiết bị; chọn múi giờ khác ngoài phạm vi bản đầu.

### FR-13 · Ảnh sang Base64

Chọn hoặc thả ảnh PNG/JPEG/WebP. Hiển thị ảnh xem trước, MIME, dung lượng và hai kết quả copy riêng: Base64 thuần và Data URL có tiền tố đúng loại ảnh. Xử lý trên trình duyệt. Từ chối tệp sai định dạng hoặc vượt giới hạn đã hiển thị trước khi chọn.

**Nghiệm thu:** ảnh PNG cho Data URL bắt đầu bằng data:image/png;base64, và phần dữ liệu giải mã khôi phục đúng các byte ban đầu.

FR-13-I01–I05: giới hạn bản đầu 5 MB, mỗi lần một tệp. Định dạng xác định theo nội dung tệp, không chỉ theo đuôi. Tệp bị từ chối không xóa kết quả hợp lệ đang hiển thị.

### FR-14 · Sinh địa chỉ mẫu

Chọn MAC hoặc IPv6, số lượng từ 1 đến 100 theo đề xuất bản đầu. Xuất mỗi địa chỉ trên một dòng và cho sao chép toàn bộ. MAC mặc định là unicast quản trị cục bộ, sáu octet hex hai chữ số. IPv6 mẫu dùng dải tài liệu 2001:db8::/32. Đảm bảo duy nhất trong lần sinh.

**Nghiệm thu:** sinh 100 địa chỉ mỗi loại, đủ 100 dòng khác nhau, parse được theo đúng loại. Giá trị 0, số lẻ thập phân hoặc 101 báo lỗi.

FR-14-G01–G04: MAC phân cách bằng dấu hai chấm, chữ thường; IPv6 viết dạng rút gọn chuẩn. Ngẫu nhiên cho dữ liệu mẫu, không yêu cầu độ ngẫu nhiên mật mã.

FR-14-G05 (đợt 7): số lượng sai thì xóa danh sách cũ, để kết quả cũ không nằm cạnh thông báo lỗi.

### FR-15 · Máy tính

Hỗ trợ số thập phân, âm, ngoặc, cộng/trừ/nhân/chia, xóa ký tự, xóa toàn bộ và nhập bằng bàn phím. Nhân/chia ưu tiên trước cộng/trừ; không thực thi biểu thức dưới dạng mã.

**Nghiệm thu:** 2+3*4 trả 14, (2+3)*4 trả 20; 0.1+0.2 hiển thị 0.3. Chia cho 0 và thiếu ngoặc có thông báo riêng, người dùng có thể sửa biểu thức.

FR-15-K01–K05: dấu chấm thập phân; kết quả tối đa 15 chữ số có nghĩa, giá trị rất lớn/rất nhỏ dùng ký hiệu khoa học. Phím Enter/= tính, Backspace xóa ký tự, Escape xóa toàn bộ. Không hỗ trợ phần trăm, lũy thừa hay nhân ngầm.

FR-15-K06–K09 (đợt 7): K06 liệt kê tối đa 20 phép tính của lần mở trang này, bấm để lấy lại, không giữ sau khi rời trang (thay cho giới hạn “không có lịch sử” của bản đầu); K07 nhận × ÷ − và báo riêng khi dùng dấu phẩy thập phân; K08 quá 200 cấp ngoặc lồng nhau báo lỗi thay vì hỏng; K09 có nút sao chép kết quả. Nghiệm thu: `2×3` trả 6; `1,5+2` nhắc dùng dấu chấm.

### FR-16 · Tính ngày

Chế độ Khoảng cách trả ngày kết thúc trừ ngày bắt đầu theo ngày lịch. Cùng ngày bằng 0, đảo chiều trả số âm. Tùy chọn “Tính cả hai ngày” cộng một vào độ lớn và giữ chiều, cùng ngày bằng 1. Chế độ Cộng/trừ ngày nhận ngày gốc và số nguyên có dấu. Giao diện hiển thị DD/MM/YYYY, kiểm tra năm nhuận và xử lý theo ngày lịch độc lập giờ mùa hè.

**Nghiệm thu:** 28/02/2024 → 01/03/2024 bằng 2 ngày, tính cả hai đầu bằng 3. 01/03/2024 trừ 1 ngày trả 29/02/2024. Từ chối 31/04/2026.

FR-16-D01–D05: phạm vi năm 0001–9999 theo lịch Gregory; kết quả ra ngoài phạm vi báo lỗi. Đảo chiều có tính cả hai ngày giữ dấu âm (−2 thành −3).

FR-16-D06 (đợt 7): kết quả cộng/trừ ngày có thứ trong tuần và nút sao chép ngày; Tra epoch (FR-12) có nút sao chép cho từng dạng giờ.

### FR-17 · Thông tin hàng ngày (Telegram/push)
Cài đặt thông tin được gửi:
- Tiêu đề và link một bài báo mới (báo tiếng Việt hoặc tiếng Anh). Cài đặt chủ đề bài báo quan tâm 
- Thời tiết
- Lịch: lịch dương, lịch âm, thông tin Giờ hoàng đạo/hắc đạo/ngũ hành/ngày kỵ
- Lời nhắc/ghi chú có trong hôm nay
Cài đặt thời gian nhận tin nhắn:
- Lặp lại Hằng ngày/ thứ trong tuần/
- Giờ nhận

**Đợt triển khai — chốt 08/12/2026:** FR-17 cần tài khoản, máy chủ gửi theo lịch, bot Telegram, nguồn tin/thời tiết/lịch âm và dữ liệu FR-02/FR-03, nên được tách khỏi đợt 3 sang spec riêng sau đợt tài khoản (feature006).

**Phạm vi đợt5 — chốt 08/12/2026, FR-17-D01–D06, N01, W01, C01, T01, F01 (feature006):** trang `/tools/daily-info` yêu cầu đăng nhập, một cài đặt mỗi tài khoản, mặc định tắt. Nội dung chọn ít nhất một nhóm: Tin tức (Tiếng Việt – VnExpress hoặc Tiếng Anh – BBC News; 1–3 chủ đề trong Mới nhất, Thế giới, Kinh doanh, Công nghệ, Khoa học, Sức khỏe, Thể thao, Giải trí; một bài mới nhất), Thời tiết (một thành phố trong danh sách cố định; trạng thái tiếng Việt, nhiệt độ thấp/cao °C, khả năng mưa %), Lịch (dương lịch; âm lịch Việt Nam UTC+7 có tháng nhuận; can chi ngày/tháng/năm; ngày hoàng đạo/hắc đạo theo 12 thần trực; giờ hoàng đạo; ngũ hành nạp âm của ngày; ngày kỵ Nguyệt kỵ 5/14/23, Tam nương 3/7/13/18/22/27 âm lịch; nguồn chính là API LIUGEMS `liu.com.vn/api/ngay/{yyyy-MM-dd}`, thêm ngày lễ, trực, sao, việc nên làm/nên tránh, hướng hỷ thần/xung, tuổi hợp/kỵ và dòng ghi nguồn; API lỗi thì dùng thuật toán tại máy chủ, phần Lịch không ghi “chưa lấy được”), Hôm nay (tiêu đề + giờ nhắc chưa hoàn tất có hạn trong ngày, tiêu đề ghi chú tạo/sửa trong ngày, tối đa10 mỗi loại; không gửi nội dung). Lặp hằng ngày hoặc các thứ trong tuần (≥1), giờ HH:mm, múi giờ IANA (mặc định thiết bị); kênh Push/Telegram/cả hai, cần ít nhất một kênh đã liên kết. Gửi trong60 giây sau giờ hẹn, tối đa một lần mỗi lần theo lịch; máy chủ ngừng thì gửi bù nếu trễ ≤60 phút, trễ hơn bỏ lần đó; giờ không tồn tại do chuyển giờ lấy thời điểm hợp lệ kế tiếp. Nguồn lỗi ghi “chưa lấy được”, phần khác vẫn gửi. Tin Telegram ≤4.000 ký tự; push có tiêu đề + tóm tắt, mở trang Thông tin hàng ngày. Có Gửi thử ngay (trả nội dung + kết quả từng kênh, không đổi lịch).

**Kênh dùng chung — FR-COM-12–15 (feature006):** liên kết Telegram bằng mã một lần hết hạn10 phút qua bot (`/start <mã>`), hủy liên kết, bot bị chặn thì tự gỡ. Push bật theo từng trình duyệt sau khi người dùng bấm và cho quyền; tắt hoặc đăng xuất gỡ liên kết trình duyệt đó; Firebase báo không hợp lệ thì ngừng gửi. Chỉ gửi ra ngoài tiêu đề/giờ hạn nhắc, nội dung bản tin và tin thử khi người dùng đã liên kết và chọn kênh; không gửi nội dung ghi chú/nhắc hay dữ liệu tiện ích cục bộ; log không chứa token, khóa, mã liên kết hay nội dung tin. Máy chủ chạy được khi thiếu cấu hình kênh (hiển thị “Máy chủ chưa cấu hình”); hướng dẫn cấu hình ở `docs/NOTIFICATION-CHANNELS-SETUP.md`.

**Nghiệm thu:** lịch Thứ 2–Thứ 6 07:00 Asia/Ho_Chi_Minh gửi đúng5 bản tin trong7 ngày, chạy lại tác vụ nền không gửi thêm; trễ30 phút gửi bù1, trễ90 phút gửi0. Ngày17/02/2026 hiển thị “Thứ Ba, 17/02/2026”, âm lịch mùng1/1 năm Bính Ngọ. Bật bản tin không chọn nội dung hoặc kênh chưa liên kết báo lỗi tại trường. Mã liên kết hết hạn/đã dùng bị từ chối; sau đăng xuất trình duyệt đó không nhận push của tài khoản cũ.

### FR-18 · JSON

Dán JSON rồi chọn Định dạng (thụt lề 2, 4 dấu cách hoặc Tab), Thu gọn hoặc Kiểm tra. Có tùy chọn sắp xếp khóa A→Z ở mọi cấp, không đổi thứ tự phần tử mảng. JSON sai báo dòng, cột và lý do bằng tiếng Việt, có nút đưa con trỏ tới vị trí lỗi. Xử lý trên trình duyệt.

**Nghiệm thu:** `{"b":1,"a":[true]}` bật sắp xếp khóa, thụt lề 2 trả `a` trước `b`; Thu gọn trả lại một dòng. JSON có dấu phẩy thừa ở cuối dòng 3 báo “Dòng 3, cột 9”. Số `12345678901234567890` và `1.0` giữ nguyên từng chữ số.

FR-18-J01–J06: giữ nguyên cách viết số và chuỗi thoát của đầu vào; dòng/cột đếm từ 1; tối đa 5.000.000 ký tự, lồng 500 cấp; khóa lặp trong một đối tượng là cảnh báo có vị trí, không phải lỗi; sửa đầu vào thì xóa kết quả cũ.

### FR-19 · Giải mã JWT

Dán token (có thể kèm “Bearer”) để xem header, payload đã định dạng, thuật toán ghi trong header và các mốc exp/nbf/iat theo giờ địa phương kèm ISO UTC. Trang luôn ghi rõ **chữ ký không được kiểm tra**, nên nội dung đọc được không chứng minh token là thật. Token không được lưu, gửi đi hay đưa vào URL/log.

**Nghiệm thu:** token ví dụ của RFC 7519 đọc được `iss` là “joe”, exp là 2011-03-22T18:43:00.000Z và báo đã hết hạn. exp sau thời điểm hiện tại 2 giờ 5 phút hiển thị “Còn 2 giờ 5 phút”. Chuỗi không đủ ba phần, sai Base64URL hoặc JWE năm phần có lý do riêng.

FR-19-T01–T03: giải mã UTF-8, giữ nguyên số lớn; token không có exp hoặc có `alg: none` được nêu rõ; exp giống mili giây có cảnh báo; tối đa 100.000 ký tự.

### FR-20 · Mã hóa văn bản

Bốn phần trên một trang: Base64 (UTF-8, có dạng an toàn cho URL), mã hóa URL (một giá trị tham số hoặc cả địa chỉ), hash SHA-256/512/384/1 bằng WebCrypto, và sinh UUID v4/v7 từ 1 đến 100. Base64 và URL có hai chiều, kết quả đổi ngay khi nhập.

**Nghiệm thu:** “Xin chào 👋” cho `WGluIGNow6BvIPCfkYs=` và giải mã lại đúng nguyên văn. SHA-256 của `abc` bắt đầu bằng `ba7816bf`. Sinh 100 UUID v7 được 100 giá trị khác nhau và đã theo thứ tự tăng. Base64 của một ảnh PNG báo dữ liệu không phải văn bản, không hiện ký tự hỏng.

FR-20-M01–M05: giải mã Base64 nhận cả hai bảng chữ, khoảng trắng và thiếu dấu =; `%` hỏng báo lỗi và giữ đầu vào; hash cần HTTPS hoặc localhost, nếu thiếu thì báo rõ; SHA-1 ghi chú không dùng cho bảo mật; tối đa 2.000.000 ký tự.

### FR-21 · So sánh văn bản

Nhập bản gốc và bản mới, chọn So sánh để thấy dòng thêm, dòng xóa cùng số dòng của mỗi bên. Có tùy chọn bỏ qua khoảng trắng, bỏ qua chữ hoa/thường, thu gọn phần giống nhau, đổi hai bên và sao chép kết quả dạng văn bản. Dấu + và − luôn đi kèm màu nền.

**Nghiệm thu:** `a b c d` so với `a x c d e` (mỗi chữ một dòng) cho thêm 2 dòng, xóa 1 dòng, 3 dòng giống nhau. Hai văn bản chỉ khác hoa thường báo không có khác biệt khi bật bỏ qua hoa/thường.

FR-21-S01–S04: so sánh theo dòng, không so từng chữ trong dòng; CRLF và LF coi như nhau; dòng chỉ có ở một bên không bị giới hạn; giữa các dòng có ở cả hai bên, hơn 5.000 dòng thêm và xóa thì báo khác nhau quá nhiều và giữ đầu vào; mỗi bên tối đa 1.000.000 ký tự; bảng hiển thị tối đa 3.000 dòng, phần sao chép có đủ.

### FR-22 · Giải thích cron

Nhập biểu thức cron 5 trường (phút giờ ngày tháng thứ), đọc câu diễn giải tiếng Việt và 10 lần chạy kế tiếp theo múi giờ thiết bị, có tên múi giờ. Nhận `*`, danh sách, khoảng, bước, tên tháng/thứ tiếng Anh và macro như `@daily`.

**Nghiệm thu:** `30 8 * * 1-5` đọc là “Lúc 08:30, vào Thứ Hai đến Thứ Sáu.”; từ Thứ Năm 24/12/2026 08:30:20, lần kế tiếp là 25/12/2026 08:30 rồi 28/12/2026 08:30. `0 7 1 * 1` chạy vào ngày 1 hoặc Thứ Hai. `60 * * * *` báo lỗi ở trường Phút. `0 0 30 2 *` báo không có lần chạy nào.

FR-22-C01–C04: theo quy tắc crontab của Linux, khi cả ngày và thứ đều được đặt (không bắt đầu bằng `*`) thì khớp một trong hai; biểu thức 6–7 trường của Spring/Quartz bị từ chối kèm giải thích; tìm trong 12 năm; giờ không tồn tại do đổi giờ mùa hè bị bỏ qua.

### FR-23 · Màu sắc

Nhập hoặc chọn một màu, đọc cùng màu đó ở dạng HEX, RGB, HSL và OKLCH, mỗi dạng sao chép riêng. Chọn thêm màu nền để đo độ tương phản WCAG 2 cho chữ thường, chữ lớn, biểu tượng/viền ô nhập, có chữ mẫu. Tạo dải 11 sắc độ (50–950) cùng sắc màu và xuất thành biến CSS.

**Nghiệm thu:** `#FF0000` cho `hsl(0 100% 50%)` và `oklch(62.8% 0.2577 29.23)`. Chữ `#767676` trên nền trắng đạt AA với tỷ lệ 4,54; `#777777` hiển thị 4,47 và không đạt, không làm tròn lên 4,5. Dải sắc độ của `#0F766E` có đúng một ô ghi “Màu chính” giữ nguyên mã đó.

FR-23-C01–C05: nhận HEX 3/4/6/8 chữ số, `rgb()`, `hsl()`, `oklch()` kiểu cũ và mới, có độ trong suốt; màu ngoài sRGB được giảm độ rực và báo rõ; màu trong suốt đo theo màu nhìn thấy trên nền; nhập sai giữ màu hợp lệ gần nhất; chưa nhận tên màu như `red`.

### FR-24 · Gradient và bóng đổ

Tạo CSS gradient (thẳng, tròn, quét góc) với 2–6 màu và vị trí phần trăm, hoặc `box-shadow` với tối đa 4 lớp có độ lệch, độ nhòe, lan rộng, màu, độ đậm, bóng trong. Xem trước ngay và sao chép mã CSS.

**Nghiệm thu:** góc 90, hai màu `#0F766E` ở 0% và `#FACC15` ở 100% cho `linear-gradient(90deg, #0F766E 0%, #FACC15 100%)`. Nhập góc 400 báo lỗi tại ô, phần xem trước giữ kết quả hợp lệ trước đó.

FR-24-G01–G04: màu được xếp theo vị trí khi xuất; nhận dấu phẩy thập phân; mã CSS chỉ được tạo từ số và màu đã kiểm tra, không chép nguyên văn ô nhập.

FR-24-G05 (đợt 7): “Thêm màu” chèn vào khoảng trống rộng nhất, với màu trung gian của hai bên.

### FR-25 · Nén và đổi cỡ ảnh

Chọn hoặc thả nhiều ảnh PNG/JPEG/WebP (tối đa 30 ảnh, mỗi ảnh 25 MB), đặt định dạng kết quả, chất lượng 1–100 và chiều rộng/cao tối đa. Mỗi ảnh hiển thị dung lượng trước/sau, phần trăm thay đổi, kích thước, tải riêng hoặc tải tất cả trong một tệp ZIP. Xử lý trên trình duyệt.

**Nghiệm thu:** ảnh 4000 × 3000 với rộng tối đa 1600 cho 1600 × 1200; ảnh 800 × 600 giữ nguyên kích thước, không phóng to. Một lô có một tệp hỏng vẫn trả các ảnh còn lại và báo lỗi theo tên tệp. Kết quả lớn hơn bản gốc được ghi rõ dấu +. Tệp ZIP mở được và chứa đúng số ảnh.

FR-25-N01–N06: định dạng xét theo nội dung tệp; tối đa 50 triệu điểm ảnh, kiểm tra từ phần đầu tệp trước khi giải mã khi đọc được; xử lý từng ảnh một; đổi cài đặt không tự nén lại mà báo cần chọn Nén lại; tên trùng thêm số; chuyển JPEG lấp nền trắng; kết quả không giữ EXIF/GPS, ảnh động chỉ còn khung đầu; rời trang thì giải phóng ảnh xem trước.

### FR-26 · Xử lý văn bản

Dán văn bản để xem số từ, ký tự (có và không tính khoảng trắng), dòng, đoạn, byte. Các nút sửa ngay văn bản: bỏ khoảng trắng thừa, bỏ dòng trống, nối dòng trong từng đoạn, bỏ mọi xuống dòng, bỏ dấu tiếng Việt, đổi chữ hoa/thường/hoa từng từ/hoa đầu câu, sắp xếp dòng, lọc dòng trùng. Có Hoàn tác từng bước và sao chép.

**Nghiệm thu:** “Đường Nguyễn Huệ” bỏ dấu thành “Duong Nguyen Hue”. Danh sách `mục 10`, `mục 9`, `ăn`, `an` sắp xếp thành `an`, `ăn`, `mục 9`, `mục 10`. Áp dụng hai thao tác rồi Hoàn tác hai lần trả lại đúng văn bản ban đầu.

FR-26-V01–V06: một ký tự là một điểm mã Unicode sau chuẩn hóa NFC, không tính ký tự xuống dòng; từ phải có chữ hoặc số; lọc trùng giữ dòng xuất hiện đầu tiên và phân biệt hoa thường; hoàn tác tối đa 20 bước, gõ thêm thì tính lại từ đầu; tối đa 1.000.000 ký tự.

FR-26-V07–V08 (đợt 7):

- V07: “Viết hoa đầu câu” và “Viết Hoa Từng Từ” giữ nguyên từ có dấu chấm hoặc @ ở giữa (`www.abc.vn`, `v1.5`), từ có chữ hoa sau chữ thường (`GitHub`) và từ viết hoa toàn bộ từ 2 chữ cái (`API`, `HCM`). Riêng dòng có từ 3 từ trở lên hoặc cả văn bản đều viết hoa thì vẫn đổi. Nghiệm thu: `ở TP. HCM và API` thành `Ở TP. HCM và API`; `THÔNG BÁO NGHỈ LỄ` thành `Thông báo nghỉ lễ`.
- V08: văn bản có một dòng dài hơn 200.000 ký tự, hoặc thao tác tạo ra dòng như vậy, bị từ chối kèm lý do, vì trình duyệt sẽ treo khi hiện dòng đó.

### FR-27 · Đọc số tiền thành chữ

Nhập số tiền nguyên, nhận câu chữ tiếng Việt để ghi hóa đơn, phiếu thu. Có đơn vị tùy chọn (mặc định “đồng”), thêm “chẵn”, và chọn cách đọc linh/lẻ, nghìn/ngàn, tư/bốn. Sao chép dạng viết hoa chữ đầu, in hoa và số đã phân nhóm.

**Nghiệm thu:** 1.250.000 đọc “Một triệu hai trăm năm mươi nghìn đồng”; 21 “hai mươi mốt”; 15 “mười lăm”; 105 “một trăm linh năm”; 1.000.001 “một triệu không trăm linh một”; 1.000.000.000.000 “một nghìn tỷ”. Nhập `1.25` báo chỉ đọc số nguyên, không đoán.

FR-27-D01–D05: tối đa 27 chữ số; nhóm toàn số 0 không đọc; nhận dấu chấm, phẩy hoặc khoảng trắng làm dấu nhóm khi mỗi nhóm đủ 3 chữ số và dùng cùng một dấu; nhận đuôi đ/đồng/VND; bỏ phần lẻ toàn số 0 khi không nhầm được (`1.250.000,00`), còn `100.00` bị từ chối vì có thể là `100.000` gõ thiếu; số âm đọc “âm”. Chưa đọc phần lẻ (xu, cent).

### FR-28 · CSV và JSON

Dán nội dung hoặc mở tệp (tối đa 5 MB) để chuyển CSV sang JSON hoặc JSON sang CSV. Tự nhận dấu phẩy, chấm phẩy, tab, gạch đứng; có thể chọn tay. Bảng xem trước hiển thị 100 dòng, 50 cột đầu; kết quả luôn đủ mọi dòng. Sao chép hoặc tải tệp; CSV tải về có BOM để Excel đọc đúng tiếng Việt.

**Nghiệm thu:** `Tên;Mã` / `"An; Bình";007` cho `[{"Tên": "An; Bình", "Mã": "007"}]`. Hai cột cùng tên `a` thành `a` và `a (2)`. Dấu nháy chưa đóng báo đúng số dòng mở. JSON `[{"a":1},{"b":2}]` cho CSV hai cột `a;b`; chọn Phẩy thì thành `a,b`. Tệp không phải UTF-8 báo cách lưu lại, không hiển thị chữ lỗi.

FR-28-T01–T08: khi ghi CSV mặc định dùng dấu chấm phẩy vì Excel cài tiếng Việt dùng phẩy làm dấu thập phân, lựa chọn hiện ngay trên trang kèm giải thích; đọc theo RFC 4180, bỏ dòng trống hoàn toàn; nhận dòng `sep=;` của Excel; dòng thiếu/thừa ô được cảnh báo; đổi kiểu số là tùy chọn, giữ nguyên mã có số 0 ở đầu và số trên 15 chữ số dạng chuỗi; đối tượng lồng nhau ghi nguyên JSON trong ô; mặc định thêm dấu `'` trước ô bắt đầu bằng `= + - @` không phải số, có thể tắt; đọc UTF-8 và UTF-16 có BOM.

### FR-29 · Ngày làm việc

Đếm số ngày làm việc giữa hai ngày, hoặc cộng/trừ một số ngày làm việc từ ngày gốc. Người dùng chọn các thứ nghỉ hằng tuần (mặc định T7, CN) và tự nhập danh sách ngày lễ. Công cụ nói rõ không có sẵn lịch nghỉ chính thức.

**Nghiệm thu:** 01/12/2026 đến 31/12/2026 có 23 ngày làm việc. 28/12/2026 đến 03/01/2027 với ngày lễ `01/01` còn 4 ngày. 24/12/2026 cộng 2 ngày làm việc là Thứ Hai 28/12/2026. Dòng lễ sai báo theo số dòng và chưa cho kết quả.

FR-29-L01–L05: tính cả hai đầu, có thể bỏ ngày bắt đầu; khoảng tối đa 100 năm; cộng/trừ tối đa 10.000 ngày và đếm từ ngày kế tiếp; danh sách lễ nhận DD/MM/YYYY, khoảng ngày, DD/MM lặp hằng năm và ghi chú; chỉ lưu danh sách trên thiết bị khi người dùng chọn Nhớ. Chưa hỗ trợ nghỉ nửa ngày.

### FR-30 · Mã QR

Tạo mã QR cho năm loại nội dung: văn bản, liên kết, Wi-Fi, danh thiếp và chuyển khoản VietQR. Mã hiện ngay khi nội dung hợp lệ, tải được PNG (từ 1.000 px) và SVG. Không gọi dịch vụ ngoài, không lưu nội dung đã nhập.

**Nghiệm thu:** mã của mỗi loại, đọc lại bằng bộ giải mã độc lập, trả đúng nội dung, kể cả tiếng Việt có dấu. VietQR tới ngân hàng ACB (970416), tài khoản 257678859, 10.000 đồng, nội dung “Chuyển tiền” cho chuỗi kết thúc bằng `62150811Chuyen tien630453E6`. Mật khẩu WPA 7 ký tự báo lỗi tại ô và không có mã.

- FR-30-Q01: văn bản mã hóa UTF-8, mức sửa lỗi M, lề trắng 4 ô, luôn đen trên trắng.
- FR-30-Q02: liên kết chỉ nhận http/https; thiếu giao thức thì thêm `https://`.
- FR-30-Q03: Wi-Fi dạng `WIFI:T:…;S:…;P:…;;`, thoát các ký tự `\ ; , : "`; có mạng ẩn và mạng không mật khẩu; nhắc rằng ai quét mã cũng xem được mật khẩu.
- FR-30-Q04: danh thiếp dạng vCard 3.0.
- FR-30-Q05: VietQR theo cấu trúc EMVCo với mẫu của NAPAS (trường 38, `A000000727`, dịch vụ `QRIBFTTA`), CRC-16/CCITT-FALSE. Nội dung chuyển khoản bỏ dấu, tối đa 25 ký tự. Số tiền chỉ nhận số nguyên hoặc nhóm nghìn cùng một dấu ngăn (`1.500.000`); có phần lẻ như `1500.5` thì báo lỗi, không tự đoán. Cạnh mã hiện đúng số tiền và nội dung mà mã chứa. Có mã ngân hàng kèm ngày lấy danh sách trong mã nguồn. Trang luôn nhắc đối chiếu tên người nhận trong app ngân hàng trước khi chuyển hoặc in, vì trang không kiểm tra được tài khoản có thật.
- FR-30-Q06: tối đa 1.000 byte; trên 300 byte có lời nhắc in to.

### FR-31 · Lịch âm dương và đếm ngày

Lịch tháng có ngày âm dưới ngày dương; chọn một ngày để xem ngày âm, can chi và số ngày còn lại. Đổi ngày dương sang âm và ngược lại, kể cả tháng nhuận. Danh sách “Sắp tới” đếm ngày tới Tết, rằm, giỗ Tổ, các ngày lễ quen thuộc và những ngày người dùng tự đặt.

**Nghiệm thu:** 17/02/2026 là 1/1 Bính Ngọ. 1/1/2030 âm là 02/02/2030 (Trung Quốc là 03/02). Năm 2025 nhuận tháng 6; hỏi 1/5 nhuận năm 2025 thì báo năm đó nhuận tháng 6. Từ 25/12/2026 còn 43 ngày tới Tết 06/02/2027.

- FR-31-A01: tính theo giờ Việt Nam UTC+7 cho các năm 1968–2100; ngoài khoảng này báo lỗi vì trước 1968 hai miền dùng quy ước khác.
- FR-31-A02: tháng 11 chứa Đông chí; khi có 13 tháng thì tháng đầu tiên không chứa trung khí là tháng nhuận.
- FR-31-A03: can chi của ngày, tháng, năm.
- FR-31-A04: ngày không tồn tại phải nói lý do (tháng thiếu, năm không nhuận, nhuận tháng khác).
- FR-31-A05: ngày tự đặt lặp hằng năm theo âm hoặc dương lịch, tối đa 50 mục, chỉ lưu trong trình duyệt này, xóa được. Tháng nhuận không lặp lại sự kiện; ngày 30 của tháng thiếu tính vào ngày 29, 29/02 tính vào 28/02 ở năm thường.
- FR-31-A06: lịch dùng được bằng phím mũi tên, Page Up/Page Down; mỗi ngày có tên đọc gồm thứ, ngày dương và ngày âm.

## 4. Dữ liệu chính

| Đối tượng | Thuộc tính nghiệp vụ | Quy tắc |
|---|---|---|
| Tài khoản | ID, username, thông tin xác thực | Username duy nhất (chữ thường); không trả thông tin xác thực qua API |
| Ghi chú | ID, chủ sở hữu, tiêu đề, nội dung, phiên bản, thời điểm cập nhật | Kiểm tra phiên bản khi sửa |
| Nhắc nhở | ID, chủ sở hữu, tiêu đề, hạn UTC, múi giờ, trạng thái, phiên bản lịch | Thông báo duy nhất theo ID và phiên bản lịch; gửi kênh ngoài tối đa một lần mỗi thông báo |
| Cài đặt thông báo | Chủ sở hữu, kênh nhắc nhở (push/Telegram), cuộc trò chuyện Telegram, mã liên kết + hạn | Mã dùng một lần, hết hạn10 phút; một cuộc trò chuyện thuộc một tài khoản |
| Trình duyệt push | ID, chủ sở hữu, token nhận push | Token duy nhất; đổi tài khoản thì chuyển chủ, đăng xuất thì gỡ |
| Cài đặt bản tin | Chủ sở hữu, bật/tắt, nhóm nội dung, chủ đề/ngôn ngữ, thành phố, thứ, giờ, múi giờ, kênh, lần gửi kế tiếp | Một mỗi tài khoản; mỗi lần theo lịch gửi tối đa một lần |
| Bộ SVG | ID, chủ sở hữu hoặc khóa cục bộ, tên, thời điểm sửa | Chỉ đồng bộ khi người dùng chọn lưu; hạn mức mỗi tài khoản2.000 mục/50 MiB, mỗi mục1 MiB (chốt đợt4) |
| Mục SVG | ID, ID bộ, tên, kích thước, tham chiếu SVG và preview | Tìm trên metadata, tên không phải khóa |
| Mẫu UI / regex / entity | ID ổn định, nhóm, từ khóa, nội dung và ví dụ | Dữ liệu mẫu quản lý cùng phiên bản website |

## 5. Yêu cầu chất lượng và kiểm thử

- **Quyền riêng tư:** dữ liệu regex tester, ảnh Base64, BMI, phép tính và mọi nội dung nhập ở công cụ FR-18–FR-31 ở lại trình duyệt. Kiểm tra network khi thao tác; log không chứa ghi chú, nội dung ảnh hay biểu thức người dùng nhập.
- **Hiệu năng SVG:** mục tiêu đề xuất trên Chrome desktop, laptop 4 lõi/8 GB, bộ đã nhập 500 SVG trung bình 10 KB/tệp. Đo 5 lần sau reload, lấy trung vị. Lưới đầu dùng được trong 2 giây, lọc tên trong 200 ms từ lần gõ cuối. Kiểm tra không đọc toàn bộ 500 tệp gốc khi mở lại.
- **Khả năng truy cập:** mọi thao tác chính dùng được bằng bàn phím, focus nhìn thấy được, lỗi gắn với trường nhập; trạng thái không chỉ dựa vào màu. Ở chiều rộng 360 px, bảng và vùng mã có thể cuộn riêng.
- **Tính tin cậy:** thử mất mạng khi lưu ghi chú/bộ SVG, tải lại sau khi lưu, hết phiên giữa thao tác, hai tài khoản trên cùng trình duyệt và worker regex hết thời gian. Chỉ báo đã lưu sau khi nơi lưu xác nhận.
- **Điều kiện hoàn thành:** kiểm tra các ví dụ nghiệm thu của FR thuộc phạm vi, có kiểm thử tích hợp cho luồng lưu tài khoản và kiểm tra thủ công luồng bàn phím, tải tệp, sao chép.

## 6. Chia đợt phát triển đề xuất

| Đợt | Spec nên tạo | Kết quả kiểm chứng |
|---|---|---|
| 1 | Khung danh mục và thư viện SVG cục bộ (phần công khai FR-01, FR-06) | Người dùng tìm được icon cũ ngay khi mở lại |
| 2 | Editor SVG; mẫu UI; entity và regex (FR-07 đến FR-11, chia theo luồng) | Có thể mang mã hoặc tài nguyên ra dùng trong dự án khác |
| 3 | Các tiện ích độc lập (FR-04, FR-05, FR-12 đến FR-16) | Từng công cụ chạy được từ URL riêng |
| 4 | Tài khoản; đồng bộ bộ SVG; ghi chú; nhắc nhở (phần còn lại FR-01, FR-06; FR-02, FR-03) | Dữ liệu riêng đúng chủ sở hữu, khôi phục được trên thiết bị khác |
| 5 | Thông tin hàng ngày (FR-17) và kênh push FCM/Telegram cho nhắc nhở (FR-02-R08–R09), sau đợt 4 | Người dùng nhận tin theo lịch đã cài đặt qua kênh đã chọn |
| 6 | Công cụ hằng ngày cho lập trình, thiết kế, văn phòng (FR-18 đến FR-29) | Mỗi công cụ chạy được từ URL riêng, không gửi dữ liệu ra ngoài trình duyệt |
| 7 | Sửa giao diện theo bản đánh giá 25/12/2026; Mã QR (FR-30), Lịch âm dương (FR-31) | Các mã FR đợt 7 có test; mã QR đọc lại được bằng bộ giải mã độc lập; Tết và tháng nhuận khớp lịch đã công bố |

Mỗi đợt có thể phát hành riêng. Trước đợt 4 cần chốt kênh thông báo khi web đóng, hạn mức lưu SVG theo tài khoản và phương thức khôi phục tài khoản. Đã chốt cho đợt4 (08/12/2026, feature005): thông báo trong web, push FCM khi web đóng làm ở đợt sau; hạn mức2.000 mục/50 MiB mỗi tài khoản; chưa có khôi phục tài khoản do chỉ dùng username.
