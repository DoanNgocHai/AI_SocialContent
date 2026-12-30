# Quy trình và phục hồi

Xem [quy trình phản biện kịch bản và phân cảnh](project/EDITORIAL_WORKFLOW.md) đang ở giai đoạn thiết kế và kiểm thử ngoại tuyến.


Định nghĩa workflow gồm version, nodes, edges, điều kiện và ngưỡng retry. Kiểm tra khóa node duy nhất, schema cổng, chu trình và tham chiếu Skill trước khi xuất bản phiên bản. Dùng vòng lặp có giới hạn riêng. Từ chối gọi đệ quy không có giới hạn. Mỗi run khóa bản định nghĩa, input hash và phiên bản tài nguyên.

Luồng chuẩn đi từ kế hoạch sang kịch bản, chia cảnh, chuẩn bị hình ảnh và giọng song song, hợp nhất, dựng, duyệt, lên lịch và thu thập số liệu. Lưu ID artifact ở checkpoint. Khi sửa cảnh, đánh dấu cũ các kết quả phụ thuộc và phát lại đúng nhánh.

| Đối tượng | Chuyển trạng thái | Điểm chặn |
|---|---|---|
| StepRun | QUEUED → RUNNING → SUCCEEDED | WAITING_QUOTA, WAITING_REVIEW, FAILED, CANCELLED |
| Revision | DRAFT → RENDERED → IN_REVIEW → APPROVED | REJECTED quay lại bản nháp mới |
| Delivery | PLANNED → SCHEDULED → SENDING → PUBLISHED | BLOCKED, UNKNOWN, FAILED, CANCELLED |

Trước mỗi lần gửi, kiểm tra trạng thái dừng, revision được duyệt, kết nối còn quyền, lease và slot. Nếu nhà cung cấp đã nhận nhưng timeout, chuyển UNKNOWN và dò external_id hoặc khóa tương quan. Nếu không đối soát được, chuyển xử lý thủ công. Không tự gửi lại trong trạng thái UNKNOWN.

Scheduler tính số slot còn thiếu theo ngày địa phương và đích. Một video dùng chung có thể cấp nhiều slot. Không tính trùng slot đang chạy. Nút dừng chặn tác vụ mới, không hứa thu hồi bài đã gửi.

V2: thêm [schema Workflow](../specs/schemas/workflow.schema.json), [node catalog](../specs/NODE_CATALOG.md) và [fixture](../specs/fixtures/workflow.json). Schema kiểm hình dạng; engine vẫn phải kiểm DAG, kiểu cổng và quyền.
