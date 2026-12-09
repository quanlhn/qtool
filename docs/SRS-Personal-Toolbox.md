# SRS | Personal Toolbox
Bản 0.3 • 08/12/2026 • Đặc tả để duyệt và chia tính năng trong Spec Kit

## 1. Mục tiêu và phạm vi

Một lập trình viên có thể mở một URL để tìm icon theo tên, chỉnh SVG, lấy HTML/CSS hoặc chạy phép chuyển đổi mà không cần cài công cụ riêng. Cùng website đó, người dùng đăng nhập có thể quản lý ghi chú, lịch nhắc và bộ SVG của mình trên nhiều thiết bị.

Trang chủ chia công cụ thành bốn nhóm: Thiết kế, Lập trình, Thời gian và Cá nhân. Mỗi công cụ có URL trực tiếp, tên, mô tả một dòng và từ khóa tìm kiếm. Khi thêm công cụ, người phát triển đăng ký các thuộc tính này cùng nhóm, quyền truy cập và trang xử lý. Trang chủ và kết quả tìm kiếm cùng đọc danh mục đó.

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

**Sidebar đầy đủ — yêu cầu 08/12/2026, FR-01-N01–N06:** sidebar hiển thị đúng17 mục tương ứng FR-01–FR-17 theo4 nhóm dưới đây. FR-01 là mục Trang chủ, phần tài khoản vẫn theo đợt riêng; FR-04 là một mục Bấm giờ và báo thức. Không thêm Trang chủ thành mục thứ18.

| Nhóm | Chức năng theo thứ tự |
|---|---|
| Thiết kế | Thư viện SVG (FR-06), Chỉnh SVG đơn giản (FR-07), Mẫu HTML/CSS (FR-08) |
| Lập trình | Ký tự HTML (FR-09), Thư viện regex (FR-10), Regex tester (FR-11), Ảnh sang Base64 (FR-13), Sinh địa chỉ mẫu (FR-14), Máy tính (FR-15) |
| Thời gian | Bấm giờ và báo thức (FR-04), Tra epoch (FR-12), Tính ngày (FR-16) |
| Cá nhân | Trang chủ (FR-01), Nhắc nhở (FR-02), Ghi chú (FR-03), BMI (FR-05), Thông tin hàng ngày (FR-17) |

Mục có trang hoạt động là liên kết đúng URL và đánh dấu trang hiện tại; khi thêm trang phải cập nhật trạng thái sidebar cùng thay đổi. Mục chưa phát triển có nhãn và thao tác mở popup “<Tên chức năng> chưa được phát triển”, không chuyển trang/đăng nhập, không đổi URL, lịch sử, mục đang chọn hoặc mất nháp. Popup có Đóng/Escape, giữ focus bên trong và trả focus về mục gọi sau khi đóng. Tên/nhóm/quyền/trạng thái nhất quán với danh mục chung; mục chưa có nếu xuất hiện ở trang chủ/tìm kiếm cũng mở popup thay vì liên kết giả.

Sidebar thu gọn vẫn có tên truy cập/nhóm/trạng thái; menu dài cuộn được tới mục cuối. Nghiệm thu: Tab/Enter mở Thư viện SVG tới `/tools/svg-library`, reload vẫn đánh dấu đúng mục; chọn Nhắc nhở chưa có khi editor đang có nháp chỉ mở popup, đóng popup giữ nguyên nháp và URL. Sau đợt FR-07–FR-11 có7 mục hoạt động (FR-01 công khai, FR-06–FR-11) và10 mục popup; điều này không có nghĩa tài khoản đã phát triển.

Sau đợt3 (feature004: FR-04, FR-05, FR-12–FR-16) có14 mục hoạt động và3 mục popup (Nhắc nhở FR-02, Ghi chú FR-03, Telegram FR-17); trang chủ/tìm kiếm liệt kê14 mục hoạt động. Sau đợt4 (feature005) có16 mục hoạt động (Nhắc nhở, Ghi chú có nhãn Yêu cầu đăng nhập) và1 mục popup (Telegram FR-17). Sau đợt5 (feature006) có17 mục hoạt động, 0 mục popup; FR-17 đổi tên thành “Thông tin hàng ngày”, có nhãn Yêu cầu đăng nhập. Trang Cài đặt thông báo không phải mục sidebar (mở từ vùng tài khoản ở header, trang Nhắc nhở và Thông tin hàng ngày).

Trong feature003, trang chủ/tìm kiếm chỉ liệt kê7 mục có trang hoạt động từ cùng danh mục; cả17 mục vẫn xuất hiện ở sidebar. Quy tắc popup áp dụng cho mọi mục chưa phát triển được hiển thị, không tạo liên kết giả.

**Làm rõ thao tác chuột/bàn phím — FR-01-N03/N05:** mỗi mục sidebar đang hoạt động mở được bằng click chuột hoặc bằng bàn phím (Tab để đưa focus tới mục, Enter để mở). Kiểm tra riêng cả hai cách ở sidebar mở rộng và thu gọn, cùng đến đúng URL/đánh dấu mục hiện tại; hỗ trợ bàn phím không thay thế thao tác chuột. Mục chưa phát triển mở cùng popup bằng click chuột hoặc Enter/Space, không chuyển trang.

**Vị trí tìm chức năng — FR-01-N07:** ô tìm nằm bên phải header chung trên mọi trang; tìm tên/từ khóa không dấu và chỉ trả công cụ đã có trang. Gõ không tự điều hướng; chọn kết quả bằng click chuột hoặc bàn phím mới mở trang và vẫn cảnh báo rời nháp nếu cần. Có nhãn, không khớp/xóa tìm kiếm/focus rõ; query không nằm trong URL/log. Ở360px có thể xuống hàng trong header nhưng vẫn căn phải, không chỉ thay bằng icon, không tràn ngang. Không nhân đôi ô tìm chức năng trong phần nội dung Trang chủ; bộ lọc riêng của từng công cụ vẫn độc lập. Nghiệm thu: thử tìm từ cả7 trang hoạt động, desktop/360px, nhập không mất trang/nháp và chọn kết quả mở đúng công cụ.

Tìm theo tên hoặc từ khóa, không phân biệt hoa thường và dấu tiếng Việt. Trạng thái rỗng cho phép xóa bộ lọc. Hiển thị nhãn yêu cầu đăng nhập trên Ghi chú và Nhắc nhở. Hỗ trợ đăng ký, đăng nhập, đăng xuất và báo lỗi khi thông tin không hợp lệ. Sau đăng xuất phải xóa dữ liệu riêng khỏi giao diện và cache phiên.

**Nghiệm thu:** khách mở URL Ghi chú, đăng nhập thành công và quay về đúng URL. Tài khoản B mở URL chi tiết của A không nhận được nội dung, kể cả gọi API trực tiếp.

**Tài khoản đợt4 — chốt 08/12/2026, FR-01-A01–A09 (feature005):** username3–32 ký tự a–z/số/`.`/`_`/`-`, đưa về chữ thường, duy nhất; mật khẩu8–72 byte, không cắt/bỏ khoảng trắng. Đăng ký vào thẳng phiên; phiên một tháng lịch UTC, tải lại không kéo dài, khôi phục từ máy chủ kể cả khi xóa localStorage. Sai đăng nhập trả một thông báo chung. Trang riêng chờ kiểm tra phiên, nhớ URL nội bộ đích. Đăng xuất qua máy chủ, có bảo vệ CSRF, xóa dữ liệu riêng khỏi giao diện. Chưa có khôi phục mật khẩu (không có email), đổi mật khẩu hay xóa tài khoản trong đợt này.

### FR-02 · Nhắc nhở

Nhập tiêu đề bắt buộc, nội dung tùy chọn, ngày giờ tương lai và múi giờ. Cho phép xem danh sách theo hạn, sửa hạn, đánh dấu hoàn tất và xóa. Máy chủ lưu thời điểm UTC cùng múi giờ gốc và tạo một thông báo cho mỗi lần đến hạn. Nhắc đã hoàn tất hoặc bị xóa trước hạn không được phát. Khi sửa hạn, lịch mới thay thế lịch cũ.

**Nghiệm thu:** đặt lịch 09:00, đóng web lúc 08:55, mở lại 09:10 thấy một thông báo đến hạn. Tải lại và chạy lại tác vụ nền không sinh thông báo trùng. Âm thanh khi đóng web hoặc gửi qua email là quyết định kênh bổ sung; Telegram/push theo FR-02-R08–R09.

**Phạm vi đợt4 — chốt 08/12/2026, FR-02-R01–R07 (feature005):** tối đa1.000 nhắc mỗi tài khoản, danh sách tách phần Hoàn tất; tiêu đề1–200 ký tự, nội dung tối đa2.000; ngày giờ phải ở tương lai và tồn tại trong múi giờ IANA đã chọn (mặc định múi giờ thiết bị). Thông báo trong web: tạo chậm nhất60 giây sau hạn khi máy chủ chạy, duy nhất theo nhắc + phiên bản lịch; hộp thông báo ở header cập nhật trong60 giây khi trang mở, hiển thị50 thông báo mới nhất, đánh dấu đã đọc. Xóa nhắc xóa thông báo của nó. Push khi web đóng: xem FR-02-R08–R09.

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

### FR-10 · Thư viện regex

Mỗi mẫu có mục đích, pattern, flags, ví dụ khớp/không khớp, phạm vi áp dụng, Copy và Thử ngay. Danh mục đầu gồm mã hex màu, IPv4, chuỗi số và định dạng ngày. Mẫu kiểm tra định dạng ngày cần nói rõ phạm vi kiểm tra ngày hợp lệ.

**Nghiệm thu:** từ mẫu màu hex, bấm Thử ngay mở tester với đúng pattern, flags và văn bản mẫu. Màu #12abEF khớp; #12xzEF không khớp.

Phạm vi mẫu đầu (FR-10-R01–R03): hex nhận `#` +3/6 chữ số hex; IPv4 gồm4 số0–255, không cho số0 đứng đầu số nhiều chữ số; chuỗi số là1 hay nhiều chữ số0–9 không dấu/thập phân; ngày chỉ kiểm tra DD/MM/YYYY với ngày01–31/tháng01–12/năm4 chữ số, không xác nhận ngày lịch/năm nhuận (31/02/2026 có thể khớp cấu trúc). Mặc định khớp toàn chuỗi, không flags. Thử ngay chuyển nguyên pattern/flags/ví dụ đúng; nếu tester có nháp trong phiên thì cho chọn giữ hoặc thay trước khi mất nội dung.

### FR-11 · Regex tester

Dùng cú pháp JavaScript. Nhập pattern, flags và văn bản vào ba trường riêng; hiển thị số kết quả, vị trí bắt đầu/kết thúc và capture groups. Theo cờ g để trả một hoặc nhiều kết quả. Vị trí tính từ 0, điểm cuối không gồm trong match. Hiển thị lỗi cú pháp và trạng thái không khớp riêng. Chạy trong worker có thể hủy khi quá thời gian.

**Nghiệm thu:** pattern (ab), cờ g, text “ab ab” trả hai khoảng [0,2) và [3,5), mỗi kết quả có nhóm 1 bằng “ab”. Match độ dài 0 không gây vòng lặp. Pattern sai báo lỗi mà vẫn giữ text.

Quy tắc bổ sung (FR-11-X01–X04): pattern nhập không có dấu `/` bao ngoài; vị trí theo đơn vị JavaScript UTF-16. Capture groups có số/tên khi có, phân biệt group không tham gia với chuỗi rỗng. Có Chạy/Dừng; ngân sách thực thi mặc định1 giây, quá hạn hủy và có trạng thái trong2 giây từ Chạy ở môi trường nghiệm thu, giữ đầu vào và cho chạy lại. Chạy mới/sửa đầu vào/rời trang không được nhận kết quả cũ như của đầu vào mới; kết quả bị hủy không coi là đầy đủ. Nghiệm thu thêm: `(?:)`/g trên `ab` cho3 match [0,0),[1,1),[2,2); flags sai báo gần trường, không xóa text; sau quá hạn vẫn chạy biểu thức hợp lệ tiếp theo. Nội dung/pattern/text không nằm trong URL, network hoặc log.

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

### FR-15 · Máy tính

Hỗ trợ số thập phân, âm, ngoặc, cộng/trừ/nhân/chia, xóa ký tự, xóa toàn bộ và nhập bằng bàn phím. Nhân/chia ưu tiên trước cộng/trừ; không thực thi biểu thức dưới dạng mã.

**Nghiệm thu:** 2+3*4 trả 14, (2+3)*4 trả 20; 0.1+0.2 hiển thị 0.3. Chia cho 0 và thiếu ngoặc có thông báo riêng, người dùng có thể sửa biểu thức.

FR-15-K01–K05: dấu chấm thập phân; kết quả tối đa 15 chữ số có nghĩa, giá trị rất lớn/rất nhỏ dùng ký hiệu khoa học. Phím Enter/= tính, Backspace xóa ký tự, Escape xóa toàn bộ. Không hỗ trợ phần trăm, lũy thừa, nhân ngầm hay lịch sử.

### FR-16 · Tính ngày

Chế độ Khoảng cách trả ngày kết thúc trừ ngày bắt đầu theo ngày lịch. Cùng ngày bằng 0, đảo chiều trả số âm. Tùy chọn “Tính cả hai ngày” cộng một vào độ lớn và giữ chiều, cùng ngày bằng 1. Chế độ Cộng/trừ ngày nhận ngày gốc và số nguyên có dấu. Giao diện hiển thị DD/MM/YYYY, kiểm tra năm nhuận và xử lý theo ngày lịch độc lập giờ mùa hè.

**Nghiệm thu:** 28/02/2024 → 01/03/2024 bằng 2 ngày, tính cả hai đầu bằng 3. 01/03/2024 trừ 1 ngày trả 29/02/2024. Từ chối 31/04/2026.

FR-16-D01–D05: phạm vi năm 0001–9999 theo lịch Gregory; kết quả ra ngoài phạm vi báo lỗi. Đảo chiều có tính cả hai ngày giữ dấu âm (−2 thành −3).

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

- **Quyền riêng tư:** dữ liệu regex tester, ảnh Base64, BMI và phép tính ở lại trình duyệt. Kiểm tra network khi thao tác; log không chứa ghi chú, nội dung ảnh hay biểu thức người dùng nhập.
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

Mỗi đợt có thể phát hành riêng. Trước đợt 4 cần chốt kênh thông báo khi web đóng, hạn mức lưu SVG theo tài khoản và phương thức khôi phục tài khoản. Đã chốt cho đợt4 (08/12/2026, feature005): thông báo trong web, push FCM khi web đóng làm ở đợt sau; hạn mức2.000 mục/50 MiB mỗi tài khoản; chưa có khôi phục tài khoản do chỉ dùng username.
