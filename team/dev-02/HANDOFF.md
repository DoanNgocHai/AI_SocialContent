# Bàn giao Dev 2 — Backend & AI Infrastructure

## 25/12/2026 · Bản nháp PR P1-C

**Tiêu đề** · P1-C chốt hợp đồng session, workspace và readiness

**Nhánh** · `feature/dev-02/P1-C` vào `develop`. Xem diff bằng `git diff develop...feature/dev-02/P1-C` trong repo chính. Reviewer là Dev 1 và người phụ trách tích hợp độc lập do Tech Lead điều phối. Repo chưa có remote và PR, nên P1-C đang IN_PROGRESS.

- OpenAPI `0.3.1-p1.1` ghi rõ cặp HTTP status và mã lỗi, chính sách cookie, điều kiện mutation, readiness và phân trang. Fixture mới ở [p1-http.json](../../specs/fixtures/p1-http.json). Fixture thành công đang dùng vẫn tiếp tục dùng được. Bản sửa đáp lại review `ac6b64d`.
- Runtime đối chiếu ở `f91ba34`, xem [lệnh và kết quả](PROGRESS.md). Thuộc tính Secure được đối chiếu theo mã API vì cụm kiểm thử dùng HTTP. Cookie chỉ đi theo đường dẫn API, nên Dev 1 cần chốt cách đọc phiên nếu dùng SSR. Dashboard hiện đọc schema Health chung. Khi triển khai client, Dev 1 cần dùng schema theo HTTP status để xử lý payload đúng shape Health nhưng sai trạng thái readiness.
- Hoàn nguyên PR P1-C bằng revert thay đổi hợp đồng sau khi kiểm tra consumer. Migration thuộc PR P1-03-BE.
- Sau khi người duyệt merge P1-C, ghi commit merge và kết quả kiểm thử qua PR trạng thái riêng của Dev 2 rồi kiểm registry. Tách toolchain và lockfile `f602414` khỏi baseline `896e3a3`, đồng bộ manifest `@ns/contracts` theo phiên bản OpenAPI đã duyệt khi manifest vào nhánh. Xác minh baseline từ checkout sạch bằng install frozen, build API và health 200. Bàn giao commit đã merge cho Dev 1.
- Sau baseline, lấy mã ứng viên theo thứ tự `ace70f9` cho Compose/worker, `7ac0549` cho migration và quyền workspace, `a03aae7` cho CI. Chạy kiểm tra riêng từng PR và ghi CI remote khi có runner. Kết quả trên ứng viên tích hợp là bằng chứng bổ trợ. T02 cấp channel thuộc P2.
## Điểm tiếp tục sau kiểm chứng

Dùng commit gốc `dacb676` khi mở PR P1-C. Nhánh `chore/lead/P1-integration-candidate` tại `aaf4c63` dùng để tham chiếu kết quả tích hợp với baseline, do chứa sẵn thay đổi của nhiều ticket. Sau khi có bằng chứng merge P1-C, chuẩn bị P1-01-BE từ develop, đối chiếu version manifest với OpenAPI 0.3.1-p1.1 và chạy frozen install, build API, health 200.
## Sau khi thực hiện local

Xem [kết quả P1](PROGRESS.md). Runtime dùng cụm ns-p1-takeover và file môi trường riêng. Khi mở lại quy trình Git, dùng diff hiện tại và bằng chứng local để chuẩn bị PR theo ticket. Workflow đã bổ sung ca phiên hết hạn và cần xác minh trên runner GitHub.
