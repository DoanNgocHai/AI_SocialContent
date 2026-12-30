# Vấn đề mở

## Rà soát 25/12/2026

- K01 đã có liên kết ba nền tảng. Việc chọn kênh được phép đăng thử còn mở ở A06. K02 và K03 còn phụ thuộc phạm vi AI và tài nguyên media.
- K04 có 10 migration local và kiểm thử quyền, còn diễn tập phục hồi nhiều worker. K05 chưa áp dụng trong giai đoạn local. K06 đã có UI đăng nhập và nhận lời mời, chưa kết luận sẵn sàng đăng ký công khai.
- K07 · A01/A02 · Đã sửa local và kiểm thử với dữ liệu thử. Còn kiểm chứng đọc hồ sơ, thu hồi và gia hạn trên tài khoản được phép.
- K08 · A09 · Bài thử mời thành viên timeout sau đăng nhập trong chuỗi, chạy riêng đạt. Đã xác nhận POST session trả 429 khi nhiều bộ dùng chung giới hạn. Chạy lại sau giới hạn đạt. Cần điều phối lịch suite. Xem [báo cáo](../../reports/REVIEW-2026-12-25.md).

## Ghi nhận lịch sử

- K01 · P2/P4 · Chưa chọn nền tảng tích hợp đầu tiên. Đóng khi kiểm tra quyền và có căn cứ lựa chọn connector thử nghiệm. Không chặn P1.
- K02 · P3 · Chưa xác minh provider, model ID, hạn mức, chi phí và quyền API. Mặc định dùng mock. Không giả định Free Only đủ sản xuất 30 video thật.
- K03 · P4 · Cần tài nguyên có quyền sử dụng để kiểm tra dựng thực tế. Nguyên mẫu HTML không phải video render.

Khi phát sinh lỗi, ghi ID, tác động, bước tái hiện, kết quả mong đợi và thực tế, hướng xử lý, bằng chứng đóng lỗi.
- K04 · P1-C · Đã kiểm tra CLI Prisma, DDL tạm và OpenAPI. Còn kiểm migration PostgreSQL thật, cạnh tranh giữa worker và tương thích API với mã triển khai.
- K05 · P1 · Chưa có remote, branch protection hoặc tài khoản Dev cụ thể. Chủ dự án phải cấu hình và chỉ định reviewer.

## Cập nhật trước P1-G · 24/12/2026

- K04 đã thử migration PostgreSQL, phục hồi, API và worker cho phạm vi P1. Còn cạnh tranh nhiều worker, quyền trên kênh và kiểm thử phần draft ngoài P1.
- K05 còn mở. Đã có Git cục bộ. Cần reviewer và remote có branch protection trước khi duyệt.
- K06 · P1 · Chưa có onboarding người dùng hoặc UI auth. Dashboard chỉ thể hiện kết nối. Dùng test fixture cho tích hợp trước khi Dev 1 hoàn thiện theo [bàn giao](../../reports/P1.md).
