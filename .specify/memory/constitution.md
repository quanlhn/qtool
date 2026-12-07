<!--
Sync Impact Report
Version change: unratified scaffold → 1.0.0 (initial adoption).
Modified principles: five template slots replaced by principles I–V; principle VI added.
Added sections: Technical Constraints; Development Workflow and Quality Gates; Governance.
Removed sections: none; template placeholders replaced.
Deferred placeholders: none.
Follow-up: reconcile email/username and notification-channel discrepancies between SRS
and CODING-PRINCIPLES before implementing FR-01/FR-02.
This report is review scratch material; remove it before committing the constitution.
-->
# Personal Toolbox Constitution

## Core Principles

### I. Mỗi công cụ có URL riêng

Mỗi công cụ PHẢI có URL trực tiếp, ổn định; mở URL hoặc tải lại trang PHẢI mở đúng công cụ.
Danh mục dùng chung PHẢI khai báo tên, mô tả một dòng, từ khóa, nhóm, quyền truy cập và route;
trang chủ và tìm kiếm PHẢI đọc cùng danh mục. Trang riêng PHẢI nhớ URL nội bộ đích khi yêu cầu
đăng nhập và quay lại đó sau khi xác thực thành công. Quy tắc này giúp từng công cụ được tìm,
đánh dấu và kiểm thử độc lập (FR-01 và FR của công cụ tương ứng).

### II. Ưu tiên xử lý và lưu dữ liệu cục bộ

Dữ liệu regex tester, ảnh Base64, BMI và phép tính PHẢI được xử lý trên trình duyệt;
không gửi nội dung nhập vào API, telemetry hoặc log. SVG cục bộ PHẢI dùng được khi chưa đăng
nhập; chỉ đồng bộ vào tài khoản khi người dùng chọn lưu. Luồng đồng bộ PHẢI giữ bản cục bộ
đến khi máy chủ xác nhận thành công. Khi thêm xử lý từ xa, spec PHẢI nêu dữ liệu được gửi,
lý do cần gửi và hành động cho phép gửi. Kiểm tra network PHẢI chứng minh các luồng cục bộ
không truyền nội dung nhập. Đây là ranh giới quyền riêng tư, không chỉ là tối ưu hiệu năng.

### III. Máy chủ xác thực và kiểm tra quyền sở hữu

Mọi thao tác đọc, tạo, sửa, xóa hoặc đồng bộ dữ liệu theo tài khoản PHẢI lấy danh tính từ
phiên đã xác thực ở máy chủ. Máy chủ PHẢI giới hạn truy cập theo chủ sở hữu, kể cả khi gọi
API trực tiếp hoặc thay ID tài nguyên. Không được tin userId trong localStorage, request
hoặc route guard để cấp quyền. Kiểm thử tích hợp PHẢI chứng minh tài khoản B không thể đọc
hay thay đổi ghi chú, nhắc nhở và bộ SVG của A. Đăng xuất hoặc đổi tài khoản PHẢI xóa dữ liệu
riêng khỏi giao diện/cache phiên và gỡ liên kết push cũ trên trình duyệt dùng chung.

### IV. Thao tác được bằng bàn phím

Mọi thao tác chính PHẢI hoàn thành được bằng bàn phím, có thứ tự focus hợp lý và focus nhìn
thấy được. Chức năng kéo thả PHẢI có cách chọn tệp bằng bàn phím. Trường nhập PHẢI có nhãn;
lỗi PHẢI gắn với trường liên quan; trạng thái không được chỉ thể hiện bằng màu. Sidebar thu
gọn vẫn PHẢI có tên truy cập cho các nút điều hướng. Ở chiều rộng 360 px, bảng và vùng mã
PHẢI cuộn riêng mà không cản trở thao tác chính. Mỗi luồng giao diện thay đổi PHẢI được
kiểm tra thủ công bằng bàn phím trước khi báo hoàn thành.

### V. Kiểm chứng bằng ví dụ nghiệm thu

Mỗi tính năng PHẢI chuyển các ví dụ nghiệm thu thuộc phạm vi trong SRS thành kiểm tra có
đầu vào, kết quả mong đợi và bằng chứng thực tế. Dùng kiểm thử tự động cho nghiệp vụ và
kiểm thử tích hợp cho lưu tài khoản, quyền sở hữu, xung đột phiên bản và lịch nhắc liên quan.
Luồng bàn phím, tải tệp và sao chép PHẢI có kiểm tra thủ công phù hợp. Không được báo đã
kiểm chứng khi chưa chạy; ghi rõ trường hợp chưa kiểm tra và môi trường còn thiếu.
Build và các kiểm thử liên quan PHẢI đạt trước khi bàn giao mã thay đổi.

### VI. Truy vết hành vi bằng FR và đồng bộ SRS

Mọi thay đổi hành vi PHẢI chỉ ra mã FR liên quan trong spec, task và mô tả thay đổi.
Kiểm tra nghiệm thu PHẢI truy ngược được về FR đó. Hành vi mới ngoài phạm vi FR hiện có
PHẢI được bổ sung vào SRS với mã FR duy nhất trước khi triển khai. Khi quyết định nghiệp vụ
thay đổi, PHẢI cập nhật `docs/SRS-Personal-Toolbox.md`, ví dụ nghiệm thu và các artifact
spec/plan/tasks liên quan trong cùng thay đổi. Không được âm thầm dùng code hoặc quyết định
kỹ thuật để thay thế nghiệp vụ đã mô tả. Mâu thuẫn tài liệu PHẢI được ghi nhận và chốt trước
khi triển khai phần bị ảnh hưởng, để SRS tiếp tục là nguồn nghiệp vụ có thể đối chiếu.

## Technical Constraints

- Mã backend đặt trong `backend/`: Java, Spring Boot, PostgreSQL; tổ chức theo tính năng,
  controller dùng DTO, service xử lý nghiệp vụ, repository truy cập dữ liệu; schema thay đổi
  bằng migration có phiên bản.
- Mã frontend đặt trong `frontend/`: Angular, TypeScript strict, Nebular; tải theo route.
  Tái sử dụng component, theme, khung `app-tool-page` và component lỗi theo
  `docs/CODING-PRINCIPLES.md`. Layout có sidebar thu gọn và vùng main-content.
- Mỗi thay đổi endpoint PHẢI cập nhật hợp đồng chung `docs/openapi.yaml` trong cùng thay đổi,
  gồm schema, ví dụ, mã lỗi, xác thực và CSRF tương ứng. Không tạo API cho xử lý thuần cục bộ.
- SVG PHẢI được kiểm tra an toàn trước preview hoặc lưu: từ chối nội dung thực thi và tài
  nguyên ngoài; editor PHẢI bảo toàn bản gốc và thuộc tính chưa chỉnh (FR-06, FR-07).
- Không ghi mật khẩu, token, nội dung ghi chú, ảnh hoặc nội dung nhập của tiện ích vào log.
  Thông tin xác thực dịch vụ gửi push chỉ được đặt phía máy chủ.
- Các lựa chọn còn ghi là đề xuất trong SRS PHẢI được chốt và đồng bộ trước khi triển khai
  tính năng liên quan. Đặc biệt cần thống nhất email/username và kênh nhắc nhở giữa SRS với
  `docs/CODING-PRINCIPLES.md`; hiến chương này không tự quyết định thay các điểm đó.

## Development Workflow and Quality Gates

1. Đọc hiến chương, SRS, nguyên tắc lập trình và tài liệu quy trình trong `docs/`.
   Xác định FR và phạm vi trước khi thay đổi hành vi.
2. Tạo spec với luồng sử dụng, ngoại lệ và ví dụ nghiệm thu; làm rõ các quyết định nghiệp vụ
   còn thiếu. Plan PHẢI kiểm tra từng nguyên tắc áp dụng và nêu cấu trúc backend/frontend.
   Tasks PHẢI ghi FR, đường dẫn, phụ thuộc và điều kiện hoàn thành.
3. Triển khai theo phạm vi spec; cập nhật SRS khi nghiệp vụ đổi và OpenAPI khi endpoint đổi.
   Không bổ sung tài khoản hoặc API vào luồng cục bộ nếu chưa thuộc phạm vi được giao.
4. Chạy build và kiểm thử liên quan. Với luồng lưu, kiểm tra mất mạng, hết phiên, thử lại,
   đổi tài khoản và chỉ báo thành công sau xác nhận của nơi lưu. Kiểm tra bàn phím, trạng
   thái rỗng, đang tải và lỗi cho giao diện bị ảnh hưởng.
5. Với FR-06, dùng bộ 500 SVG theo điều kiện đo tại SRS; xác minh tệp trùng tên, lỗi từng
   tệp, tìm sau reload và không đọc toàn bộ nội dung gốc khi mở lại. Với FR-11, kiểm tra
   worker hết thời gian và match độ dài 0. Chỉ áp dụng các cổng này khi FR thuộc phạm vi.
6. Khi review/bàn giao, ghi FR, kết quả kiểm tra, sai lệch và bằng chứng còn thiếu.
   Không coi một ví dụ nghiệm thu chưa đạt là đã hoàn thành.

## Governance

Hiến chương này quy định các ràng buộc chung của Personal Toolbox. SRS mô tả nghiệp vụ;
`docs/CODING-PRINCIPLES.md` hướng dẫn triển khai; `docs/Spec-Kit-Personal-Toolbox.md` hướng dẫn
quy trình. Khi có mâu thuẫn, PHẢI nêu rõ và thống nhất tài liệu trước khi triển khai phần
bị ảnh hưởng; không tự bỏ qua nguyên tắc để giải quyết mâu thuẫn.

Mọi sửa đổi hiến chương PHẢI mô tả lý do, nguyên tắc thay đổi, FR/artifact bị ảnh hưởng và
cách chuyển đổi nếu có. Chủ dự án phê duyệt sửa đổi qua yêu cầu trực tiếp hoặc review.
Mỗi spec, plan và review thay đổi PHẢI kiểm tra tuân thủ; ngoại lệ PHẢI ghi lý do, phạm vi,
ảnh hưởng và được chủ dự án chấp thuận trước khi áp dụng.

Phiên bản dùng MAJOR.MINOR.PATCH: tăng MAJOR khi bỏ hoặc định nghĩa lại nguyên tắc không
tương thích; tăng MINOR khi thêm nguyên tắc hoặc mở rộng ràng buộc; tăng PATCH khi chỉ làm
rõ câu chữ không đổi ý nghĩa. Mỗi lần sửa PHẢI cập nhật ngày Last Amended, giữ ngày Ratified
ban đầu và ghi báo cáo ảnh hưởng để review. Bản 1.0.0 là lần ban hành đầu tiên từ scaffold.

**Version**: 1.0.0 | **Ratified**: 2026-12-07 | **Last Amended**: 2026-12-07
