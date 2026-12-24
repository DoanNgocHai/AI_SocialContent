# Skill trong sản phẩm

Phân biệt Skill ứng dụng của người dùng và hướng dẫn phát triển trong .agents/skills. Skill ứng dụng gồm SKILL.md, schema đầu vào/ra, prompt và tham chiếu tùy chọn. Lưu phiên bản bất biến, checksum, tác giả, workspace, công cụ yêu cầu và bộ ví dụ đánh giá.

Import vào vùng chờ. Kiểm tra dung lượng, đường dẫn, tệp liên kết và loại nội dung. Không chạy lệnh kèm theo. Chỉ cho dùng công cụ đã cấp quyền trong ngữ cảnh hiện tại. Nội dung tham chiếu không được mở rộng quyền truy cập.

Ví dụ skill chia cảnh nhận topic, script và durationMs. Trả scenes có ordinal, narration, prompt, durationMs. Kiểm tra thứ tự, tổng thời gian, trường bắt buộc và giới hạn. Chỉ nạp phần tham chiếu cần dùng. Phiên bản mới chạy thử trên cùng bộ ví dụ, so sánh lỗi, chi phí và chất lượng trước khi kích hoạt. Rollback bằng đổi phiên bản cho lần chạy mới.

V2: [Skill manifest schema](../specs/schemas/skill.schema.json) và [fixture](../specs/fixtures/skill.json). Đây là Skill ứng dụng, không phải 11 coding skills của Codex.
