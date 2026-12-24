# Nhiệm vụ tổng — 32 mục nghiệp vụ

Danh mục cấp cha giữ nguyên từ v1; không đánh dấu thủ công tại đây. Trạng thái tổng hợp từ `team/tasks.json` và 3 tệp `status.json`. Mỗi mục được chia BE + FE. Gate contract C và nghiệm thu G ở mỗi Phase. Chạy `python3 scripts/team_status.py` để xem việc sẵn sàng.

## P1 · Nền tảng

- **P1-01** Khởi tạo pnpm, Turborepo, web và API, chứng minh build từ checkout sạch.
- **P1-02** Thêm Postgres, Redis, worker và health check bằng Compose.
- **P1-03** Tạo Prisma migration, workspace và membership, kiểm tra chéo tenant.
- **P1-04** Lắp khung web, cấu hình mẫu không chứa khóa và kiểm tra CI trên DB tạm.

## P2 · Quản lý kênh

- **P2-01** Dựng CRUD thương hiệu, nhóm, tài khoản và kênh với quyền theo vai trò.
- **P2-02** Tạo connector giả cho ba nền tảng, ghi ma trận quyền và đánh giá connector đầu tiên.
- **P2-03** Liên kết bảng, sơ đồ, trạng thái tạm dừng và đồng bộ thử.
- **P2-04** Tạo outbox, lịch và xử lý lỗi từng đích cho video có sẵn.

## P3 · Sản xuất nội dung

- **P3-01** Triển khai gateway giả, registry model, quota và ledger.
- **P3-02** Kiểm tra định tuyến Claude, fallback và chính sách Free Only.
- **P3-03** Tạo wizard, chiến dịch và lịch 30 ngày cho ba kênh.
- **P3-04** Tạo Skill chia cảnh và kiểm tra schema, tổng thời lượng, checkpoint.

## P4 · MVP video

- **P4-01** Dựng storyboard, lưu revision và sửa riêng một cảnh.
- **P4-02** Ghép ảnh, phụ đề, giọng có sẵn với FFmpeg rồi kiểm tra ffprobe.
- **P4-03** Gắn duyệt vào revision và kiểm tra lại lịch trước khi gửi.
- **P4-04** Chạy xuyên suốt với mock rồi xác minh một connector được phép, ghi riêng hai kết quả.

## P5 · Tự động hóa

- **P5-01** Xây React Flow và kiểm tra DAG trước khi chạy.
- **P5-02** Thêm sub-workflow, retry giới hạn và phục hồi lease.
- **P5-03** Thêm bộ đệm 7 ngày, thử thiếu quota và tránh slot trùng.
- **P5-04** Kiểm thử dừng khẩn cấp, duyệt theo điều kiện và Skill phiên bản hóa.

## P6 · Tăng trưởng

- **P6-01** Đồng bộ snapshot chỉ số, xử lý dữ liệu thiếu.
- **P6-02** So sánh video cùng nền tảng và cùng tuổi bài đăng.
- **P6-03** Tạo gợi ý kèm bằng chứng, chấp nhận hoặc từ chối.
- **P6-04** Phân tích chi phí theo nội dung và kiểm tra bộ nhớ tách workspace.

## P7 · Studio nâng cao

- **P7-01** Thêm bộ nhận diện, nhân vật và asset có quyền sử dụng.
- **P7-02** Thử timeline, sửa bằng hội thoại và hoàn tác.
- **P7-03** Bản địa hóa phụ đề và giọng, giữ liên kết video nguồn.
- **P7-04** Sửa theo lô, xem trước tác động và kiểm tra duyệt lại.

## P8 · SaaS và mở rộng

- **P8-01** Rà soát phân quyền tenant, vai trò và hạn mức gói.
- **P8-02** Kiểm thử credit bằng giao dịch giả, kiểm tra trùng webhook.
- **P8-03** Tách worker, thử mất kết nối, backup và khôi phục.
- **P8-04** Kiểm tra adapter NextAI tùy chọn, cô lập mẫu chia sẻ và nghiệm thu standalone.
