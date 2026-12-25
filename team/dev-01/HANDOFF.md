# Bàn giao DEV 1 — Frontend & Product

Review P1-C tại f8e309e, đối chiếu baseline 896e3a3 và test tại f91ba34. Diff của nhánh review/dev-01/P1-C gồm ghi chú bàn giao, tiến độ và blocker Dev 1. Kết quả kiểm tra ở [PROGRESS.md](PROGRESS.md).

Dev 2 có thể giữ shape Session, Workspace, WorkspacePage và hai workspace tổng hợp để dựng mock thành công. Yêu cầu Dev 2 xử lý các phát hiện về lỗi session, cookie và readiness. Đề nghị Tech Lead điều phối người duyệt P1-C và thứ tự tích hợp P1-C, toolchain, P1-01-BE.

Khi cả P1-C và P1-01-BE có commit trên develop và DONE evidence, kiểm tra lại registry rồi mở nhánh P1-01-FE từ develop. Dùng shell Next.js đã bàn giao. Tiếp theo thực hiện P1-02-FE cho trạng thái kết nối và retry, P1-03-FE cho login và chuyển workspace, P1-04-FE cho layout và responsive.

Tiêu chí P1-03-FE: tải workspace A, bắt đầu request A còn chờ, rồi chuyển sang B. Hủy request cũ và xóa cache phạm vi A trước khi hiển thị B. Kiểm tra response A đến muộn không nạp lại cache hoặc xuất hiện trên màn hình, kể cả khi B trả 403. Khi quay về A, phải tải dữ liệu mới. Kiểm tra thêm 401 do hết phiên, logout 204 và logout khi API mất kết nối. Bàn giao PR FE kèm ảnh giao diện, lệnh và kết quả kiểm thử.
