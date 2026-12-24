# Vấn đề mở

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
