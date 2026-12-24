---
name: nextsocial-video-engine
description: Dùng trong NextSocial AI khi cần dựng video, storyboard hoặc phụ đề.
---

# nextsocial-video-engine

Đọc [tài liệu liên quan](../../../docs/PRD.md) và [quy tắc dự án](../../../AGENTS.md). Xác định ID việc trong danh mục TASKS.md của vai trò.

1. Lập manifest cảnh theo mili giây và xác minh nguồn tài nguyên.
2. Triển khai thay đổi nhỏ nhất đáp ứng tiêu chí của việc đang làm. Dùng dữ liệu thử cô lập.
3. Chạy FFmpeg với mảng đối số, kiểm tra ffprobe, sửa một cảnh và so sánh hash.
4. Cập nhật PROGRESS.md và HANDOFF.md của vai trò hiện tại trong team/ với lệnh, kết quả và rủi ro chưa kiểm tra.

## Đầu ra

Manifest, thông số đầu ra và test T05, T06. Nếu thiếu điều kiện chạy, ghi rõ phần bị chặn.
