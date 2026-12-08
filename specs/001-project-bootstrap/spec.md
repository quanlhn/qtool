# Feature Specification: Khởi tạo Personal Toolbox

**Feature Branch**: Không tạo nhánh mới; dùng checkout hiện tại.
**Created**: 2026-12-07
**Status**: Ready for implementation
**Input**: Khởi tạo project trong frontend/ và backend/, tuân thủ CODING-PRINCIPLES.md.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Khởi chạy nền tảng (Priority: P1)

Lập trình viên lấy mã nguồn, cài các điều kiện tiên quyết và khởi chạy hai phần ứng dụng theo hướng dẫn.

**Why this priority**: Đây là nền tảng trước khi triển khai các FR nghiệp vụ.
**Independent Test**: Build hai project từ cấu hình được lưu trong repository.

**Acceptance Scenarios**:
1. **Given** môi trường đáp ứng hướng dẫn, **When** build và chạy backend, **Then** ứng dụng khởi động, không tạo tài khoản hay endpoint nghiệp vụ ngầm.
2. **Given** PostgreSQL đã cấu hình, **When** chạy profile lưu trữ, **Then** kết nối được kiểm tra và migration có phiên bản được hỗ trợ.

### User Story 2 - Mở khung trang công khai (Priority: P2)

Khách mở trang chủ và điều hướng bằng bàn phím trong khung chung (nền tảng phần công khai FR-01).

**Why this priority**: Các công cụ sau này cần cùng một khung và danh mục.
**Independent Test**: Mở trang chủ, thu gọn/mở sidebar, tải lại đường dẫn và kiểm tra màn hình 360px.

**Acceptance Scenarios**:
1. **Given** khách mở trang chủ, **When** trang tải, **Then** thấy tiêu đề, danh mục rỗng trung thực và sidebar có thể thu gọn.
2. **Given** sidebar thu gọn, **When** điều hướng bằng bàn phím, **Then** điều khiển có tên truy cập và focus rõ, vùng nội dung dùng chiều rộng còn lại.
3. **Given** URL chưa tồn tại, **When** mở trực tiếp hoặc tải lại, **Then** thấy trang không tìm thấy cùng khung và liên kết về trang chủ.

### Edge Cases

- Backend mặc định không cần cơ sở dữ liệu; profile PostgreSQL phải báo lỗi khi cấu hình kết nối sai.
- Danh mục chưa đăng ký công cụ phải hiển thị trạng thái rỗng, không tạo công cụ giả.
- Font được đóng gói cục bộ, không phụ thuộc dịch vụ font bên ngoài lúc chạy.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-01 (subset)**: Khởi tạo khung trang công khai, danh mục metadata dùng chung và các điểm mở rộng route theo nhu cầu; chỉ đăng ký công cụ khi có triển khai thực tế.
- **FR-01 (foundation)**: Các trang dùng khung tiêu đề/nội dung chung, sidebar có thể thu gọn, xử lý trang không tồn tại và component lỗi có tùy chọn thử lại.
- **Technical scope**: Hai project có cấu hình build, dependency cố định/lockfile, kiểm tra smoke và hướng dẫn chạy; chuẩn bị PostgreSQL/migration nhưng chưa thêm schema nghiệp vụ.
- **Privacy/accessibility**: Khung không gửi dữ liệu người dùng; các điều khiển chính có thể dùng bằng bàn phím và ở 360px.

### Key Entities

- **ToolDefinition**: ID, tên, mô tả, từ khóa, nhóm, quyền truy cập và route; danh mục ban đầu rỗng.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: Hai project build thành công và smoke checks đạt, có hướng dẫn tái lập từ checkout mới.
- **SC-002**: Khách mở trang chủ và trang không tồn tại; điều khiển sidebar hoạt động bằng bàn phím và không làm tràn ngang tại 360px.
- **SC-003**: Không có endpoint nghiệp vụ, bảng tài khoản, nội dung công cụ hoặc truyền dữ liệu tiện ích trong lần khởi tạo này.

## Assumptions

- Đây là công việc hạ tầng và phần khung của FR-01, không phải hoàn thành toàn bộ FR-01 hoặc FR-06.
- Các FR công cụ, đăng nhập/khôi phục phiên, tài khoản, FCM và đồng bộ nằm ngoài phạm vi.
- Mâu thuẫn email/username và thông báo web/FCM giữ nguyên để chốt trước tính năng tài khoản/nhắc nhở.
- Không bổ sung FR mới trong SRS vì không thêm nghiệp vụ mới; backend chưa công bố API nghiệp vụ.
