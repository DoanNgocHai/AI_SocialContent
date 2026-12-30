# NextSocial AI · Hướng dẫn phát triển

Codex phụ trách toàn bộ dự án theo yêu cầu chủ dự án. Phản hồi tiếng Việt, giữ định danh kỹ thuật. Một người thực hiện cả web, API, worker, database và kiểm thử. Các thư mục vai trò trong team lưu lịch sử bàn giao.

## Bắt đầu phiên

- Đọc [bước tiếp tục](docs/project/HANDOFF.md), [tiến độ](docs/project/PROGRESS.md), [lộ trình](docs/project/ROADMAP.md) và [kiến trúc source](docs/engineering/ARCHITECTURE.md). Tra [quy chuẩn](docs/engineering/CODING_STANDARDS.md), [kiểm thử](docs/engineering/TESTING.md) và [skills](docs/SKILLS.md) theo phạm vi.
- Đối chiếu file, migration, kết quả test và thay đổi có sẵn. Dùng [danh mục công việc](docs/project/TASKS.md) và `team/tasks.json` để kiểm tra phạm vi và dependency. Chọn phần nhỏ nhất có thể tích hợp và kiểm chứng tiếp theo.
- Theo yêu cầu hiện tại, làm việc local và chưa thực hiện quy trình Git remote. Registry cũ giữ bằng chứng lịch sử. Ghi từng phần đã triển khai và kết quả kiểm chứng vào tài liệu tiến độ chung. Phân biệt chạy local, chạy CI và phê duyệt phát hành.

## Thay đổi mã

- Giữ NestJS dạng modular monolith. Controller nhận HTTP, service kiểm quyền và điều phối, repository truy vấn dữ liệu. Web dùng contracts và API. Worker dùng payload từ contracts, đọc lại quyền và trạng thái tại nguồn dữ liệu.
- Giữ Standalone First, simulation và FREE_ONLY. Chỉ kết nối tài khoản thật, gọi API tính phí, đăng bài, push hoặc triển khai production khi chủ dự án cấp quyền. Che secret trong log và dùng DB thử riêng khi kiểm thử có ghi dữ liệu.
- Khi đổi hợp đồng hoặc migration, cập nhật DTO, tài liệu, fixture, kiểm thử và consumer liên quan. Chạy kiểm thử mục tiêu và kiểm thử hồi quy trước khi ghi kết quả. Bàn giao blocker và điểm tiếp tục cụ thể trong tài liệu chung.
