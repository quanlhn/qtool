# Data model — nền tảng FR-01

## ToolDefinition

- `ToolDefinition.id`: readonly string, duy nhất, ổn định.
- `ToolDefinition.name`: readonly string, tên hiển thị không rỗng.
- `ToolDefinition.description`: readonly string, mô tả một dòng không rỗng.
- `ToolDefinition.keywords`: readonly string array.
- `ToolDefinition.group`: enum ToolGroup: design, development, time, personal.
- `ToolDefinition.access`: enum ToolAccess: public, authenticated.
- `ToolDefinition.route`: readonly string, đường dẫn nội bộ bắt đầu bằng `/`.

Danh mục ban đầu rỗng. Chưa có entity lưu trữ, tài khoản hoặc state transition nghiệp vụ. Mỗi công cụ sẽ được đăng ký cùng lazy route ở spec của nó.
