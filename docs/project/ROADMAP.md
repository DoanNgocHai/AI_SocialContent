# Lộ trình triển khai một người

## 30/12/2026 · V04–V07

Mốc tiếp theo là sửa và kiểm chứng một tập hoàn chỉnh, ưu tiên độ khớp giữa hành động và ảnh, câu mở và kết luận, rồi nghe chuyển giọng qua các khung. Xem [kết quả thử](EDITORIAL_WORKFLOW.md) và [cách dùng](VIDEO_STUDIO_V3.md). Duyệt đầu ra trước khi xét S16.

## 30/12/2026 · V01–V03

Studio xử lý điểm cắt trong câu, giữ hồ sơ series và kiểm tra ảnh về đúng khung. [Phạm vi và thao tác](VIDEO_STUDIO_V3.md). Cần đánh giá chất lượng thực từ bước kiểm chứng đến ảnh. Trước khi xem xét S16 cần kiểm chứng video và quy trình duyệt.

## 29/12/2026 · S15 · Nhân vật và bối cảnh theo shot

S15 đã hỗ trợ tính nhất quán bằng prompt. S16 dự kiến chuyển đúng phiên bản MP4 sang khâu duyệt và lên lịch, giữ bước xác nhận trước khi đăng.

## 29/12/2026 · S13 · Clip từ ảnh đã duyệt

Timeline linh hoạt đã nối gflow-cli qua cầu nối local. Duyệt ảnh rồi tạo từng clip có xác nhận hoặc tạo các clip thiếu với trần 0 credit. Cho phép dừng sau clip hiện tại. Kiểm thử dùng phản hồi Flow giả lập và tệp có sẵn. Chưa tạo clip mới trên Google hoặc thử khóa ElevenLabs thật.

## 29/12/2026 · S11–S12 · Xuất MP4 linh hoạt local

Mở Ảnh phân cảnh, chọn shot đã có ảnh để thêm clip MP4 tùy chọn. Duyệt hết ảnh, lưu rồi xác nhận Xuất MP4. Có thể quay lại bản đã lưu để tải. Clip 3–10 giây, bỏ tiếng gốc. Shot thiếu clip dùng ảnh tĩnh sau xác nhận. Bản dựng tối đa 10 phút, có phụ đề mềm và giọng tải lên. Chưa tạo clip Flow tự động cho timeline linh hoạt hay đưa MP4 dài vào lịch đăng.

Ưu tiên hiện tại theo [bảng trạng thái](CURRENT.md). Duy trì bản xuất MP4 60 giây trong lúc hoàn thiện timeline linh hoạt. Tiếp theo là kiểm tra tải dài và tích hợp đầu ra vào luồng duyệt. Dùng AI Gateway theo hạn mức và Google Flow tùy chọn. Kế hoạch mô hình cục bộ trong các bản bàn giao cũ là lịch sử. Tự động đăng thật vẫn cần quyền riêng.

## Hai đợt bàn giao MVP

Mỗi đợt gộp database, API, giao diện, worker nếu cần và kiểm thử. Bàn giao một lần sau khi đi hết luồng. Mã P1–P8 bên dưới dùng để tra yêu cầu và truy vết.

1. **Nội dung và lịch đa kênh.** Dùng workspace, thương hiệu và kênh đã có. Người dùng tạo nội dung, lưu bản sửa, duyệt và đặt lịch cho nhiều kênh. Lịch gắn đúng bản đã duyệt và hiển thị trạng thái chờ xử lý. Kiểm tra phân quyền, cách ly workspace, kênh tạm dừng, đổi bản sau duyệt và lịch trùng. Gộp phần lịch của P2-04, chiến dịch của P3-03 và revision/duyệt của P4-01, P4-03.
2. **Sản xuất và bàn giao video.** Từ nội dung đã lập lịch, chỉnh cảnh, dùng tài nguyên có quyền sử dụng, render video và xuất tệp cùng caption theo kênh để đăng thủ công. Kiểm tra tệp bằng ffprobe, quyền tải, trạng thái lỗi và retry. Chạy một bài xuyên suốt từ nội dung đến tệp xuất. Gộp P3-04 và phần sản xuất video của P4.

Bỏ ticket đồng bộ giả P2-03, delivery đăng giả và gateway AI giả khỏi đường triển khai MVP. Dùng fixture tối thiểu trong test khi cần cô lập dịch vụ ngoài. Adapter đã có tiếp tục phục vụ hồi quy. Đăng theo lịch lên nền tảng và nhập dữ liệu tự động từ nền tảng phụ thuộc vào việc chủ dự án cấp quyền kết nối thật. Tách trạng thái đã lên lịch, đã xuất và đã đăng.

Các chức năng chuyên sâu về AI, tự động hóa, phân tích, studio và SaaS được giữ trong backlog. FREE_ONLY, kiểm tra quyền workspace và kiểm thử hồi quy áp dụng cho cả hai đợt.

## Phạm vi tham chiếu của kế hoạch ban đầu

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
