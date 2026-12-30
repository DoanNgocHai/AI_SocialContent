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

## Viết kịch bản và thiết kế cảnh cho Studio

- Chọn cấu trúc theo chủ đề và đối tượng. Ví dụ, bắt đầu bằng kết quả rồi kể lại quy trình, đặt giả thuyết rồi kiểm chứng, hoặc theo chân nhân vật giải quyết vấn đề. Giữ chính xác dữ kiện gốc, danh từ riêng và thứ tự khi người dùng đã chỉ định.
- Lập sáu cảnh có vai trò khác nhau, mỗi cảnh 10 giây. Lời đọc, hình và chuyển động cùng mô tả một ý. Phần kết phải trả lời được điều phần mở đầu gợi ra. Tránh sáu câu hỏi liên tiếp hoặc một hình được diễn đạt lại nhiều lần.
- Xác định yếu tố cần giữ giữa các cảnh như nhân vật, trang phục, đạo cụ và bối cảnh. Đổi điểm nhìn, khoảng cách, hành động, lớp không gian và điểm sáng theo mạch kể. Dùng phong cách phù hợp, ví dụ tài liệu cho quy trình thực tế, bí ẩn cho giả thuyết hoặc minh họa cho khái niệm trừu tượng.
- Với ảnh Flow, kết hợp chủ thể, hành động, môi trường, bố cục, ánh sáng và chất liệu. Giữ vùng phụ đề và khung dọc 9:16. Mô tả ngắn của Studio giới hạn 135 ký tự. Chi tiết bổ sung lưu theo cảnh trong flow.details. Với clip, chọn chuyển động hợp vật lý có điểm bắt đầu, diễn tiến và kết thúc. Giữ lời nhắc đã sửa bằng tay.
- Kiểm thử cảnh chưa có ảnh → nhận ảnh → xác nhận áp dụng → dùng làm khung đầu, cùng trường hợp đổi cảnh và đổi prompt trong lúc chờ. Không tự xác nhận Generate hoặc sử dụng credit. Đánh giá kết quả thật riêng với thử nghiệm tiện ích.

## Đầu ra

Manifest, thông số đầu ra và test T05, T06. Nếu thiếu điều kiện chạy, ghi rõ phần bị chặn.
