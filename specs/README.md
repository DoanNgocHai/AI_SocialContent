# Đặc tả triển khai v3 — contract-first
Đây là thiết kế dự thảo MVP P1–P4, không phải migration/API đã deploy hoặc SDK đã chạy. Phase sau mở rộng theo task registry chứ không đóng cứng toàn bộ tương lai. Dev2 chịu trách nhiệm review và chuyển draft thành generated contracts, Prisma, OpenAPI trong packages theo từng Phase; Dev1 duyệt mock shape; Lead nghiệm thu. Không copy schema draft thẳng vào production.

- [OpenAPI 3.1 draft](openapi.json), [Prisma schema dự thảo](schema.prisma), [Workflow JSON Schema](schemas/workflow.schema.json), [Skill manifest JSON Schema](schemas/skill.schema.json).
- [Fixture campaign](fixtures/campaign.json), [Fixture workflow](fixtures/workflow.json), [Fixture skill](fixtures/skill.json).
- [Roles](RBAC.md), [Runtime config](RUNTIME.md), [Node catalog](NODE_CATALOG.md), [Screen contracts](SCREENS.md), [Integration research](INTEGRATION_RESEARCH.md).
- [42 màn hình](UI_MATRIX.md), [tiêu chí của 80 ticket](ACCEPTANCE.md), [danh mục 25 loại node](nodes.json).
- [Từ điển 36 model](DATA_DICTIONARY.md), [DDL khởi tạo](bootstrap.sql), [ràng buộc SQL bổ sung](guards.sql).
- [Hạ tầng dev](../compose.yaml), [biến môi trường](../.env.example), [kiểm chứng và giới hạn](../reports/VALIDATION-v3.md).

## Đọc trước P1-C

Dùng OpenAPI 3.1 làm hợp đồng đề xuất cho 61 operation trên 47 path. Đối chiếu ví dụ, schema lỗi, session và phạm vi quyền trước khi duyệt. Dev2 sở hữu thay đổi shared contract, Dev1 xác nhận mock, Lead kiểm tra nghiệm thu. Phiên bản tài liệu v3 không đồng nghĩa đã hoàn thành P1-C.

Phân biệt User toàn cục và Membership trong workspace. ChannelGrant ghép membership với kênh cùng workspace. Revision và Delivery có khóa ngoại ghép để ngăn sai content. Revision có thể trống ở bước PLANNED, bắt buộc khi lên lịch. Kiểm APPROVED đúng bản trong giao dịch trước khi thực thi. UsageLedger chống lặp theo provider connection và event ID. Lưu lượng tiền theo đơn vị nhỏ nhất, chính xác tới 12 chữ số thập phân. Khi tổng hợp tránh chuyển qua float.

Ưu tiên schema.prisma và guards.sql cho cấu trúc DB, openapi.json cho wire format. Những tài liệu mô tả nghiệp vụ cũ chỉ là diễn giải. Khác biệt giữa enum UI và API phải được ánh xạ trong adapter. Dùng FREE_ONLY, FREE_FIRST hoặc BUDGETED cho chính sách thanh toán, tách khỏi mục tiêu chất lượng hoặc tốc độ.
