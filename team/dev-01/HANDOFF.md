# Bàn giao DEV 1 — Frontend & Product

Review P1-C tại f8e309e, đối chiếu baseline 896e3a3 và test tại f91ba34. Diff của nhánh review/dev-01/P1-C gồm ghi chú bàn giao, tiến độ và blocker Dev 1. Kết quả kiểm tra ở [PROGRESS.md](PROGRESS.md).

Dev 2 có thể giữ shape Session, Workspace, WorkspacePage và hai workspace tổng hợp để dựng mock thành công. Yêu cầu Dev 2 xử lý các phát hiện về lỗi session, cookie và readiness. Đề nghị Tech Lead điều phối người duyệt P1-C và thứ tự tích hợp P1-C, toolchain, P1-01-BE.

Khi cả P1-C và P1-01-BE có commit trên develop và DONE evidence, kiểm tra lại registry rồi mở nhánh P1-01-FE từ develop. Dùng shell Next.js đã bàn giao. Tiếp theo thực hiện P1-02-FE cho trạng thái kết nối và retry, P1-03-FE cho login và chuyển workspace, P1-04-FE cho layout và responsive.

Tiêu chí P1-03-FE: tải workspace A, bắt đầu request A còn chờ, rồi chuyển sang B. Hủy request cũ và xóa cache phạm vi A trước khi hiển thị B. Kiểm tra response A đến muộn không nạp lại cache hoặc xuất hiện trên màn hình, kể cả khi B trả 403. Khi quay về A, phải tải dữ liệu mới. Kiểm tra thêm 401 do hết phiên, logout 204 và logout khi API mất kết nối. Bàn giao PR FE kèm ảnh giao diện, lệnh và kết quả kiểm thử.
## Điểm tiếp tục sau kiểm chứng

Review mới nhất ở [tiến độ](PROGRESS.md). Dùng OpenAPI 0.3.1-p1.1 tại `aaf4c63` để đối chiếu UI. Dashboard hiện dùng schema Health chung cho cả HTTP 200 và 503. Khi nhận P1-02-FE, cần phân loại theo cặp status HTTP và payload, kể cả 503 có status ready hoặc hai dịch vụ đều true. Khi nhận P1-03-FE, kiểm thử cookie có Path /api/v1 và tình huống response workspace cũ đến muộn. Mở P1-01-FE khi P1-C và P1-01-BE đủ bằng chứng merge trên develop.
## Sau khi thực hiện local

Xem [kết quả P1](PROGRESS.md). Các trang /dashboard và /workspaces đã có trên cụm thử. Kiểm tra Chrome bằng scripts/check-dashboard.mjs và file môi trường của cụm. Test sử dụng account tổng hợp và dọn dữ liệu thử. Các ticket chính thức vẫn chờ quy trình Git khi khôi phục quy trình đó.
