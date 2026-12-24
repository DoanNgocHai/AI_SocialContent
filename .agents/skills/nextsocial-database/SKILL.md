---
name: nextsocial-database
description: Dùng trong NextSocial AI khi cần thay đổi Prisma hoặc migration.
---

# nextsocial-database

Đọc [tài liệu liên quan](../../../docs/DATABASE.md) và [quy tắc dự án](../../../AGENTS.md). Xác định ID việc trong danh mục TASKS.md của vai trò.

1. Lập bảng khóa ngoại, unique và đường truy vấn cần index.
2. Triển khai thay đổi nhỏ nhất đáp ứng tiêu chí của việc đang làm. Dùng dữ liệu thử cô lập.
3. Chạy trên DB mới và bản dữ liệu mẫu cũ, thử rollback hoặc khôi phục.
4. Cập nhật PROGRESS.md và HANDOFF.md của vai trò hiện tại trong team/ với lệnh, kết quả và rủi ro chưa kiểm tra.

## Đầu ra

Migration, kết quả đối soát và kế hoạch phục hồi. Nếu thiếu điều kiện chạy, ghi rõ phần bị chặn.
