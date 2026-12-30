# Nhật ký quyết định

| Câu | Quyết định |
|---|---|
| 1–5 | Cá nhân tiến tới SaaS, đa mục tiêu, mở rộng linh hoạt, web, connector từng nền tảng |
| 6–9 | Workspace → thương hiệu → kênh, nhóm linh hoạt, Account Center, Wizard, chiến dịch đa cách phân phối |
| 10–12 | Workflow đa cấp, gateway riêng, kết hợp nhiều phương thức tạo video |
| 13–15 | Storyboard, timeline, chat và sửa lô. Thư viện nhân vật, phong cách, ngôn ngữ |
| 16–18 | Autopilot theo quy tắc, lịch thích ứng, phân tích tăng trưởng và thử nghiệm |
| 19–21 | Dashboard đa chế độ, quản lý nguồn lực, Skill Studio. Mặc định Free Only |
| 22–24 | Lịch đa kênh, connector chính thức / webhook / trung gian / thủ công, lưu trữ đa nguồn |
| 25–27 | Độc lập, tùy chọn NextAI. Một VPS trước rồi mở rộng worker. Ba cấp giao diện |
| 28–30 | Monorepo TypeScript, Python khi cần. Lõi workflow riêng. MVP xuyên suốt sau P4 |
| 31–33 | NextSocial AI, Modern AI SaaS, nguyên mẫu liên kết các màn hình |
| 34 bổ sung | Claude làm provider, điều phối hoặc chuyên gia theo bước, tuân thủ chính sách phí |
| 35–36 | Codex phát triển theo giai đoạn, tự kiểm tra, lưu tiến độ và bàn giao |
| 37 | Dual Dev: Monorepo chung, FE/Backend chia owner, API contract-first, Tech Lead điều phối, review chéo và gate theo Phase |

Câu 34 ban đầu chuyển sang thảo luận Claude. Không coi đó là lựa chọn nhà cung cấp API cụ thể. Các chi tiết hợp đồng, thứ tự nhiệm vụ và ngưỡng kiểm thử trong bộ này là đề xuất triển khai, có thể điều chỉnh theo bằng chứng.



Quyết định triển khai đề xuất v2: Dev2 sở hữu manifest, lockfile, migrations và contract; Dev1 sở hữu UI; Tech Lead giữ registry/gate. Có thể điều chỉnh tải công việc bằng PR có người duyệt.
## 25/12/2026 · Một người phụ trách và ranh giới module

Theo yêu cầu chủ dự án, Codex phụ trách toàn bộ NextSocial. Tiến độ và bàn giao chung thay cho các nhật ký phân vai trong vận hành hiện tại. Registry vai trò cũ lưu lịch sử, ID và quan hệ phụ thuộc.

Giữ modular monolith. Tách auth, workspace, catalog và health thành module NestJS. Gom mã UI theo tính năng và tách job BullMQ khỏi bootstrap. Tổ chức theo nghiệp vụ để connector P2-02 có module sở hữu rõ ràng. Xem [bản đồ source](ARCHITECTURE.md).
