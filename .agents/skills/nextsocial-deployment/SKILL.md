---
name: nextsocial-deployment
description: Dùng trong NextSocial AI khi cần chuẩn bị Docker Compose hoặc kế hoạch phát hành.
---

# nextsocial-deployment

Đọc [tài liệu liên quan](../../../docs/engineering/ARCHITECTURE.md) và [quy tắc dự án](../../../AGENTS.md). Xác định ID việc trong danh mục TASKS.md của vai trò.

1. Kiểm tra cấu hình, secret, volume, health check và phiên bản migration.
2. Triển khai thay đổi nhỏ nhất đáp ứng tiêu chí của việc đang làm. Dùng dữ liệu thử cô lập.
3. Thử khởi động lại và khôi phục trên môi trường tách biệt, không tự triển khai thật.
4. Cập nhật PROGRESS.md và HANDOFF.md của vai trò hiện tại trong team/ với lệnh, kết quả và rủi ro chưa kiểm tra.

## Đầu ra

Hướng dẫn vận hành, rollback và kết quả T01. Nếu thiếu điều kiện chạy, ghi rõ phần bị chặn.
