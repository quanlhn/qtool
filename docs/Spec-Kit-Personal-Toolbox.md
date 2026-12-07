# Khởi tạo Personal Toolbox với Spec Kit và Codex

## 1. Tạo dự án trong PowerShell

Chuẩn bị Git, Python 3.11 trở lên, uv và Codex CLI đã đăng nhập. Nếu thiếu uv, trên Windows có thể chạy `winget install --id astral-sh.uv -e` rồi mở lại PowerShell. Tại thư mục cha nơi muốn đặt mã nguồn, chạy:

```powershell
git --version
uv --version
codex --version
uv tool install specify-cli
uv tool update-shell
```

Nếu PowerShell chưa nhận lệnh specify, mở cửa sổ mới tại cùng thư mục. Sau đó chạy:

```powershell
specify init personal-toolbox --integration codex
Set-Location personal-toolbox
specify check
New-Item -ItemType Directory -Path docs -Force
```

Tải SRS đi kèm và đặt tại docs/SRS-Personal-Toolbox.md. Nếu file nằm trong Downloads, dùng:

```powershell
Copy-Item (Join-Path $env:USERPROFILE 'Downloads/SRS-Personal-Toolbox.md') ./docs/
Test-Path ./docs/SRS-Personal-Toolbox.md
codex
```

Test-Path phải trả True. Spec Kit tạo cấu hình và kỹ năng cho agent; mã ứng dụng Angular được tạo ở bước triển khai. Nếu đã có repository, vào đúng thư mục gốc, kiểm tra git status rồi dùng `specify init --here --integration codex` thay cho lệnh tạo thư mục dự án mới. Giữ các chỉ dẫn AGENTS.md hiện có.

## 2. Trong chat Codex

Gửi từng khối riêng, đọc kết quả trước khi gửi bước kế tiếp. Ký hiệu $ ở đây là tên skill trong Codex. Nếu Codex không tìm thấy skill, kiểm tra đang đứng ở gốc dự án, chạy specify integration list từ PowerShell và mở lại phiên Codex.

### Một lần cho cả dự án

```text
$speckit-constitution Đọc docs/SRS-Personal-Toolbox.md. Đặt nguyên tắc cho Personal Toolbox: mỗi công cụ có URL riêng, ưu tiên xử lý dữ liệu cục bộ, kiểm tra quyền sở hữu ở máy chủ khi lưu theo tài khoản, dùng được bằng bàn phím và kiểm thử bằng ví dụ nghiệm thu. Gắn mỗi thay đổi hành vi với mã FR và cập nhật SRS khi quyết định nghiệp vụ thay đổi.
```

### Spec đầu tiên: tìm lại icon đã nhập

```text
$speckit-specify Đọc docs/SRS-Personal-Toolbox.md. Xây phần công khai FR-01 và luồng cục bộ FR-06. Khách mở Thư viện SVG từ trang chủ, kéo thả nhiều file, thấy kết quả từng file, lọc theo tên và mở lại bộ cũ sau reload. Bảo toàn các file trùng tên. Đưa bộ 500 icon và trường hợp tệp lỗi vào tiêu chí chấp nhận. Tài khoản, đồng bộ cloud và chỉnh SVG thuộc spec sau.
```

Đọc spec được tạo. Nếu còn quyết định có ảnh hưởng đến hành vi, dùng `$speckit-clarify`. Ví dụ cần phân biệt file hỏng với trường hợp trình duyệt hết dung lượng giữa một lần nhập.

```text
$speckit-plan Dùng Angular standalone, TypeScript strict và route tải theo nhu cầu. Danh mục đọc cấu hình chung. Đề xuất IndexedDB cho metadata, thumbnail và SVG gốc; tách đường đọc chỉ mục khỏi đọc nội dung. Thiết kế import có lỗi từng file, preview an toàn và đo hiệu năng đúng điều kiện trong SRS. Spec này chạy hoàn toàn trên trình duyệt. Ghi rõ cấu trúc thư mục, mô hình dữ liệu, các kiểm thử và cách chạy ứng dụng từ checkout mới.
```

```text
$speckit-tasks Chia công việc theo các luồng mở trang, nhập tệp, tìm kiếm, khôi phục sau reload và đo hiệu năng. Mỗi task ghi rõ tiêu chí hoàn thành, đường dẫn liên quan và phụ thuộc.
```

```text
$speckit-implement Thực hiện các task đã duyệt. Chạy build và kiểm thử, ghi chính xác kết quả của luồng import → lọc tên → reload, liệt kê phép đo hiệu năng còn thiếu nếu chưa đo được.
```

```text
$speckit-converge Đối chiếu bản chạy với spec đầu tiên, nhất là tệp trùng tên, nhập lỗi một phần, tải lại và hiệu năng của bộ 500 icon. Nêu tiêu chí nào còn thiếu bằng chứng.
```

Nếu còn sai lệch, quay lại implement rồi converge đến khi đạt. Kiểm tra trực tiếp bằng một thư mục icon thường dùng trước khi chuyển tính năng.

## 3. Áp dụng cho tính năng kế tiếp

Giữ constitution chung. Tạo spec mới theo bảng đợt phát triển ở mục 6 của SRS. Ví dụ cho editor:

```text
$speckit-specify Đọc FR-07 và luồng mở một mục từ FR-06 trong docs/SRS-Personal-Toolbox.md. Người dùng mở icon hai màu, đổi màu một path, hoàn tác, xem trước, tải bản sửa hoặc lưu thành mục mới. Giữ nguyên SVG gốc và các thuộc tính chưa chỉnh. Ghi tiêu chí kiểm tra SVG đầu ra sau khi mở lại.
```

Đề xuất kỹ thuật khi tới phần tài khoản: thêm Spring Boot và PostgreSQL cho người dùng, ghi chú, lịch nhắc và metadata bộ SVG. Chốt nơi lưu nội dung tệp và kênh nhắc ở bước plan của tính năng tương ứng. Các lựa chọn này độc lập với lần khởi tạo đầu tiên.

## Tài liệu đối chiếu

- [GitHub Spec Kit – cài đặt và quy trình SDD](https://github.com/github/spec-kit#spec-driven-development)
- [Cú pháp gọi skill theo từng agent](https://github.github.io/spec-kit/integrations/cli.html)
- [Cài đặt uv](https://docs.astral.sh/uv/getting-started/installation/)
