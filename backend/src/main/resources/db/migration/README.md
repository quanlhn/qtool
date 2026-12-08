# Versioned PostgreSQL migrations

`V1__accounts_notes_reminders_svg.sql` (feature 005) tạo app_user, note, reminder, notification, svg_collection, svg_account_item. Thay đổi schema tiếp theo dùng `V2__…`. Không sửa migration đã chạy. Hibernate dùng `ddl-auto=validate`.
