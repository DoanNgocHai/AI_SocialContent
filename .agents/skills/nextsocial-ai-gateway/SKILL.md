---
name: nextsocial-ai-gateway
description: Dùng trong NextSocial AI khi cần thêm model, hạn mức hoặc định tuyến.
---

# nextsocial-ai-gateway

Đọc [tài liệu liên quan](../../../docs/AI_GATEWAY.md) và [quy tắc dự án](../../../AGENTS.md). Xác định ID việc trong danh mục TASKS.md của vai trò.

1. Khai báo capability, giá, nguồn và adapter giả cho model.
2. Triển khai thay đổi nhỏ nhất đáp ứng tiêu chí của việc đang làm. Dùng dữ liệu thử cô lập.
3. Mô phỏng hết quota, giá không rõ, response lỗi và tranh ngân sách.
4. Cập nhật PROGRESS.md và HANDOFF.md của vai trò hiện tại trong team/ với lệnh, kết quả và rủi ro chưa kiểm tra.

## Đầu ra

Nhật ký chọn tuyến đã ẩn dữ liệu và test T04, T09. Nếu thiếu điều kiện chạy, ghi rõ phần bị chặn.
