> Cập nhật P1 ngày 24/12/2026. Xem [runtime đã kiểm tra](../P1_LOCAL.md) và [giới hạn](../../reports/P1.md). Các mô tả chưa có ứng dụng bên dưới thuộc thời điểm phát hành starter v3.

# Kiểm thử và nghiệm thu

P1 tạo script ở gốc cho lint, typecheck, test, build, test:e2e. Trước đó các lệnh pnpm là mục tiêu, không báo đã chạy. Dùng dữ liệu tổng hợp, đồng hồ cố định, database riêng và adapter giả mặc định. Ghi phiên bản công cụ, lệnh, mã thoát và bằng chứng đã che thông tin riêng.

| ID | Thử nghiệm | Kết quả mong đợi |
|---|---|---|
| T01 | Khởi tạo từ checkout sạch, khởi động lại Compose | Web, API, worker sẵn sàng, dữ liệu giữ nguyên |
| T02 | Thành viên B đọc ID kênh A và gọi worker chứa ID đó | Không rò dữ liệu hoặc phát tác vụ |
| T03 | Tạo kế hoạch 30 ngày × 3 đích, gọi lại cùng khóa | 30 nội dung, 90 đích, không trùng |
| T04 | Free Only hết quota, có sẵn khóa trả phí | 0 yêu cầu trả phí, trạng thái chờ rõ ràng |
| T05 | 6 cảnh, mỗi cảnh 10 giây, lỗi cảnh 5 | Chỉ chạy lại cảnh 5 và bước phụ thuộc. ffprobe xác nhận 9:16, 60 giây sai số tối đa một khung hình |
| T06 | Duyệt rồi sửa cảnh | Phiên bản cũ bị chặn gửi, bản mới chờ duyệt |
| T07 | 27/30 đích thành công, 2 lỗi tạm thời chắc chắn chưa gửi, 1 timeout chưa rõ | Giữ 27 kết quả, chỉ thử lại 2, đối soát 1 |
| T08 | Tắt worker sau checkpoint, bật lại và dừng khẩn cấp | Không tạo đầu ra trùng, không có lần gửi mới sau khi dừng |
| T09 | 2 tác vụ tranh phần ngân sách cuối cùng | Chỉ một giữ được hạn mức, hoàn và ghi nhận đúng một lần |
| T10 | Duyệt, lập lịch, xem kết quả trên 3 kích thước | Điều hướng được bằng bàn phím, không tràn ngang trang |
| T11 | Tắt adapter NextAI | Luồng độc lập vẫn chạy |
| T12 | Đối soát một đích nền tảng đã được phép | Có ID ngoài và trạng thái xác minh. Thiếu quyền ghi BLOCKED, không thay bằng mock |

Chạy kiểm thử mục tiêu sau từng thay đổi. Cuối giai đoạn chạy toàn bộ kiểm tra đã có liên quan, nêu rõ test chưa chạy và lý do. Không chấm đạt tích hợp thật chỉ dựa vào kết quả CI giả lập.
