# Lộ trình 8 giai đoạn

Mốc MVP nằm cuối P4. Các mã T dẫn tới TESTING.md. Dùng docs/PHASE_REPORT.md để ghi kết quả.

## P1 · Nền tảng

Khởi tạo pnpm, Turborepo, web và API, chứng minh build từ checkout sạch. Thêm Postgres, Redis, worker và health check bằng Compose. Tạo Prisma migration, workspace và membership, kiểm tra chéo tenant. Lắp khung web, cấu hình mẫu không chứa khóa và kiểm tra CI trên DB tạm.

Nghiệm thu bằng T01, T02 cùng bằng chứng cho từng việc P1.

## P2 · Quản lý kênh

Dựng CRUD thương hiệu, nhóm, tài khoản và kênh với quyền theo vai trò. Tạo connector giả cho ba nền tảng, ghi ma trận quyền và đánh giá connector đầu tiên. Liên kết bảng, sơ đồ, trạng thái tạm dừng và đồng bộ thử. Tạo outbox, lịch và xử lý lỗi từng đích cho video có sẵn.

Nghiệm thu bằng T02, T07, T10 cùng bằng chứng cho từng việc P2.

## P3 · Sản xuất nội dung

Triển khai gateway giả, registry model, quota và ledger. Kiểm tra định tuyến Claude, fallback và chính sách Free Only. Tạo wizard, chiến dịch và lịch 30 ngày cho ba kênh. Tạo Skill chia cảnh và kiểm tra schema, tổng thời lượng, checkpoint.

Nghiệm thu bằng T03, T04, T09 cùng bằng chứng cho từng việc P3.

## P4 · MVP video

Dựng storyboard, lưu revision và sửa riêng một cảnh. Ghép ảnh, phụ đề, giọng có sẵn với FFmpeg rồi kiểm tra ffprobe. Gắn duyệt vào revision và kiểm tra lại lịch trước khi gửi. Chạy xuyên suốt với mock rồi xác minh một connector được phép, ghi riêng hai kết quả.

Nghiệm thu bằng T03–T07, T10, T12 cùng bằng chứng cho từng việc P4.

## P5 · Tự động hóa

Xây React Flow và kiểm tra DAG trước khi chạy. Thêm sub-workflow, retry giới hạn và phục hồi lease. Thêm bộ đệm 7 ngày, thử thiếu quota và tránh slot trùng. Kiểm thử dừng khẩn cấp, duyệt theo điều kiện và Skill phiên bản hóa.

Nghiệm thu bằng T04, T07–T09 cùng bằng chứng cho từng việc P5.

## P6 · Tăng trưởng

Đồng bộ snapshot chỉ số, xử lý dữ liệu thiếu. So sánh video cùng nền tảng và cùng tuổi bài đăng. Tạo gợi ý kèm bằng chứng, chấp nhận hoặc từ chối. Phân tích chi phí theo nội dung và kiểm tra bộ nhớ tách workspace.

Nghiệm thu bằng T02, T10 cùng bằng chứng cho từng việc P6.

## P7 · Studio nâng cao

Thêm bộ nhận diện, nhân vật và asset có quyền sử dụng. Thử timeline, sửa bằng hội thoại và hoàn tác. Bản địa hóa phụ đề và giọng, giữ liên kết video nguồn. Sửa theo lô, xem trước tác động và kiểm tra duyệt lại.

Nghiệm thu bằng T05, T06, T10 cùng bằng chứng cho từng việc P7.

## P8 · SaaS và mở rộng

Rà soát phân quyền tenant, vai trò và hạn mức gói. Kiểm thử credit bằng giao dịch giả, kiểm tra trùng webhook. Tách worker, thử mất kết nối, backup và khôi phục. Kiểm tra adapter NextAI tùy chọn, cô lập mẫu chia sẻ và nghiệm thu standalone.

Nghiệm thu bằng T01, T02, T08, T09, T11 cùng bằng chứng cho từng việc P8.

## Điều phối theo nhóm
Giữ 8 Phase và 32 mục cha; mỗi Phase có contract C, 4 FE + 4 BE và gate G. Xem [phụ thuộc](../../team/DEPENDENCIES.md). P4 MVP simulation vẫn không thay thế xác minh connector thật.
