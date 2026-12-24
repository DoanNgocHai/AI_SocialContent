# Quy chuẩn phát triển

- TypeScript strict. Xác thực dữ liệu ngoài biên, schema phiên bản hóa trong packages/contracts. Không gửi entity chứa trường nội bộ về trình duyệt.
- Module nghiệp vụ phụ thuộc interface. Adapter riêng cho provider và connector. Mock và thật dùng chung bộ kiểm thử hợp đồng.
- Ghi thời gian UTC và múi giờ IANA gốc. Biểu diễn tiền bằng đơn vị nhỏ nhất và mã tiền tệ. Định dạng vi-VN khi hiển thị.
- Kiểm tra vai trò và workspace tại API và worker. Che token, prompt riêng tư và dữ liệu truy cập trong log. Dùng requestId, runId và deliveryId để đối soát.
- Migration theo hướng thêm trước, chuyển dữ liệu, kiểm tra rồi mới loại bỏ cột cũ. Kiểm thử trên DB dùng một lần. Không xóa dữ liệu để sửa lỗi migration.
- Thêm test cho đường thành công, lỗi và chạy lại. Mọi thay đổi API cập nhật ví dụ và bên gọi cùng lúc. Ghim phiên bản công cụ đã kiểm tra trong manifest và lockfile.

## Quyền sở hữu và review
Xem [team ownership](../../team/OWNERSHIP.md). Không ghi đè shared state hoặc lockfile; chỉnh contract bằng PR có review. Ghi ID task và bằng chứng theo role, không sửa tiến độ người khác.

## Công cụ P1

Dùng TypeScript strict, NodeNext cho backend và bundler cho Next. Biome kiểm lint, .editorconfig quy định LF, UTF-8 và thụt lề. Chạy pnpm exec biome format --write trên tệp vừa sửa, pnpm lint, pnpm typecheck, pnpm test, pnpm build và test tích hợp liên quan trước PR. Thay đổi DTO cần cập nhật OpenAPI, fixture và test cùng lúc.
