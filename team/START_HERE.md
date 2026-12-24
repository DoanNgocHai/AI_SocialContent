> Cập nhật P1 ngày 24/12/2026. Xem [runtime đã kiểm tra](../docs/P1_LOCAL.md) và [giới hạn](../reports/P1.md). Các mô tả chưa có ứng dụng bên dưới thuộc thời điểm phát hành starter v3.

# Khởi động cho 2 Dev
Giải nén **một** bản, tạo remote Monorepo chung; không gửi hai source ZIP độc lập. Chủ repo xác nhận phân vai, quyền repo và người duyệt Tech Lead. Tạo develop từ initial docs commit. Hai Dev clone riêng hoặc worktree riêng. Dùng cùng commit baseline. Chưa có app production, chưa có remote được cấu hình.
## Dev1 — prompt cho Codex
```text
Đọc AGENTS.md và team/dev-01/AGENTS.md. Tôi là DEV 1.
Chạy python3 scripts/team_status.py --role dev-01.
Đọc TASKS/PROGRESS/HANDOFF của vai trò. Review P1-C và chờ baseline P1-01-BE nếu bị chặn.
Chỉ triển khai task READY của DEV1, dùng mock theo contracts, không sửa backend/root lockfile.
Tự test, cập nhật status/tiến độ riêng, chuẩn bị PR và bàn giao. Không gọi API thật hoặc đăng thật.
```
## Dev2 — prompt cho Codex
```text
Đọc AGENTS.md và team/dev-02/AGENTS.md. Tôi là DEV 2.
Chạy python3 scripts/team_status.py --role dev-02.
Bắt đầu P1-C, chuẩn bị contract và fixture; chờ Dev1 + Tech Lead review.
Sau khi P1-C DONE, triển khai P1-01-BE baseline và bàn giao commit cho Dev1.
Chỉ tiếp tục task READY; không sửa UI; test, ghi trạng thái riêng và PR. Free Only, simulation mặc định.
```
## Tech Lead — phiên Codex điều phối riêng
```text
Đọc AGENTS.md và team/tech-lead/AGENTS.md.
Chạy python3 scripts/team_status.py, đối chiếu Git/PR và evidence thực tế.
Review P1-C, phát hiện xung đột phạm vi, quản lý blocker.
Khi đủ phụ thuộc, chạy nghiệm thu gate, viết báo cáo, đề xuất merge cho người duyệt.
Không tự nhận đã merge/đăng thật; không tự làm task FE/BE hoặc thay đổi kiến trúc.
```
Codex không tự chạy khi phiên đóng; người vận hành khởi động phiên tiếp theo.
