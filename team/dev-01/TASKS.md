# DEV 1 — Frontend & Product

Danh sách đọc; trạng thái chỉ ghi vào status.json của vai trò này. Không chọn việc của vai trò khác.

## P1-01-FE
- Phụ thuộc: P1-C, P1-01-BE
- Đầu ra: Tạo app web Next.js, layout, route placeholder, theme và cấu hình localhost theo manifest root.
- Nghiệm thu: Web build độc lập; truy cập Dashboard và trạng thái backend offline.

## P1-02-FE
- Phụ thuộc: P1-C, P1-01-FE, P1-01-BE
- Đầu ra: Xây trang trạng thái hệ thống, lỗi kết nối và skeleton tải dữ liệu.
- Nghiệm thu: Hiển thị ready/degraded/offline, retry không reload toàn trang.

## P1-03-FE
- Phụ thuộc: P1-C, P1-02-FE, P1-01-BE
- Đầu ra: Xây đăng nhập, chọn workspace, switch workspace và trang thiếu quyền.
- Nghiệm thu: Mock hai workspace: chuyển workspace không giữ cache cũ; 403 không lộ dữ liệu.

## P1-04-FE
- Phụ thuộc: P1-C, P1-03-FE, P1-01-BE
- Đầu ra: Design tokens, sidebar, responsive, command palette và kiểm thử giao diện P1.
- Nghiệm thu: Không tràn ở 390/768/1440px, light/dark, keyboard focus.

## P2-01-FE
- Phụ thuộc: P2-C
- Đầu ra: Danh sách, form CRUD brand, nhóm, account, channel; lọc và tìm kiếm.
- Nghiệm thu: Mock create/edit/delete, validate bắt buộc, hiển thị 403/409.

## P2-02-FE
- Phụ thuộc: P2-C, P2-01-FE
- Đầu ra: Màn hình kết nối 3 nền tảng, trạng thái quyền và lỗi, hướng dẫn thủ công.
- Nghiệm thu: Mock OAuth success/expired/denied; không hiển thị Connect thật khi chưa hỗ trợ.

## P2-03-FE
- Phụ thuộc: P2-C, P2-02-FE
- Đầu ra: Channel Map + Table view, đổi nhóm, pause và đồng bộ mock.
- Nghiệm thu: Node mở đúng channel; lọc và trạng thái đồng bộ cùng nguồn.

## P2-04-FE
- Phụ thuộc: P2-C, P2-03-FE
- Đầu ra: Publishing Center, upload metadata, lịch hàng loạt, bảng kết quả từng đích.
- Nghiệm thu: Hiển thị thành công/thất bại/unknown riêng; không gửi lại tất cả.

## P3-01-FE
- Phụ thuộc: P3-C
- Đầu ra: AI Providers/Resource dashboard, cấu hình model và hạn mức, log định tuyến.
- Nghiệm thu: Hiển thị 'ước tính' và 'không rõ' khác 0; secret không hiện từ API.

## P3-02-FE
- Phụ thuộc: P3-C, P3-01-FE
- Đầu ra: Model Router UI: manual/auto, Free Only/First, Claude và reason/fallback.
- Nghiệm thu: Free Only không cho bật route chưa xác minh miễn phí; chờ quota rõ ràng.

## P3-03-FE
- Phụ thuộc: P3-C, P3-02-FE
- Đầu ra: Wizard từng câu, campaign 7/14/30 ngày, preview kế hoạch và content planner.
- Nghiệm thu: Fixture nấu ăn: preview 30 content và 90 deliveries, sửa trước khi duyệt.

## P3-04-FE
- Phụ thuộc: P3-C, P3-03-FE
- Đầu ra: Script editor + scene preview, prompt, Skill chọn phiên bản, chạy lại một cảnh.
- Nghiệm thu: JSON lỗi có thông báo, chỉnh prompt không mất bản cũ.

## P4-01-FE
- Phụ thuộc: P4-C
- Đầu ra: Storyboard editor, kéo thứ tự, chọn asset, revision history.
- Nghiệm thu: Sửa scene tạo revision mới; không ghi đè dữ liệu đã duyệt.

## P4-02-FE
- Phụ thuộc: P4-C, P4-01-FE
- Đầu ra: Preview player, progress SSE/polling, retry render và file lỗi.
- Nghiệm thu: Mock queued/running/failed/succeeded; link tải artifact khi sẵn sàng.

## P4-03-FE
- Phụ thuộc: P4-C, P4-02-FE
- Đầu ra: Approval Center, duyệt hàng loạt theo revision, lịch chặn khi chỉnh sửa.
- Nghiệm thu: Duyệt rồi sửa: hiển thị cần duyệt lại; không hiển thị 'đã đăng' giả.

## P4-04-FE
- Phụ thuộc: P4-C, P4-03-FE
- Đầu ra: Luồng E2E: wizard → storyboard → render → approval → schedule → analytics placeholder.
- Nghiệm thu: Playwright/mock flow 3 kích thước và keyboard; rõ Simulation/Real.

## P5-01-FE
- Phụ thuộc: P5-C
- Đầu ra: Visual Workflow Builder React Flow, node config và cổng kết nối.
- Nghiệm thu: Ngăn cạnh sai kiểu, chu trình; render graph đã lưu.

## P5-02-FE
- Phụ thuộc: P5-C, P5-01-FE
- Đầu ra: Run timeline, log từng node, retry/resume và checkpoint preview.
- Nghiệm thu: Chọn đúng node lỗi; phân biệt waiting/running/failed.

## P5-03-FE
- Phụ thuộc: P5-C, P5-02-FE
- Đầu ra: Smart Scheduler view: buffer, quota, slot trống và điều chỉnh lịch.
- Nghiệm thu: Hiển thị số ngày dự phòng và lý do chờ; cảnh báo trùng slot.

## P5-04-FE
- Phụ thuộc: P5-C, P5-03-FE
- Đầu ra: Autopilot control, conditional approval, emergency stop, Skill version UI.
- Nghiệm thu: Xác nhận stop; hiện pending vs stopped; không hứa thu hồi bài đã gửi.

## P6-01-FE
- Phụ thuộc: P6-C
- Đầu ra: Analytics dashboard, metric availability, bộ lọc và nguồn.
- Nghiệm thu: Thiếu chỉ số hiển thị N/A, không vẽ bằng 0.

## P6-02-FE
- Phụ thuộc: P6-C, P6-01-FE
- Đầu ra: Viral Detector và bảng so sánh video cùng cửa sổ.
- Nghiệm thu: So sánh cùng platform/age; số liệu mẫu có nhãn.

## P6-03-FE
- Phụ thuộc: P6-C, P6-02-FE
- Đầu ra: Growth recommendation inbox, preview/chấp nhận/từ chối.
- Nghiệm thu: Không tự thêm vào kế hoạch khi chưa cấp quyền.

## P6-04-FE
- Phụ thuộc: P6-C, P6-03-FE
- Đầu ra: Cost/ROI report, memory summaries và bộ lọc workspace.
- Nghiệm thu: Số chi phí estimated/actual tách rõ; thiếu doanh thu N/A.

## P7-01-FE
- Phụ thuộc: P7-C
- Đầu ra: Brand Kit và Character/Style/Asset Library.
- Nghiệm thu: Tìm, chọn reference; trạng thái rights unknown chặn publish.

## P7-02-FE
- Phụ thuộc: P7-C, P7-01-FE
- Đầu ra: Timeline editor, undo/redo và AI edit preview.
- Nghiệm thu: Chỉnh clip/subtitle, undo, xem diff trước áp dụng.

## P7-03-FE
- Phụ thuộc: P7-C, P7-02-FE
- Đầu ra: Localization setup, preview voice/subtitle variants.
- Nghiệm thu: Hiện source/variant lineage và locale riêng.

## P7-04-FE
- Phụ thuộc: P7-C, P7-03-FE
- Đầu ra: Batch Edit chọn nhiều video, xem tác động và duyệt lại.
- Nghiệm thu: Preview item-level changes; xác nhận; báo kết quả từng item.

## P8-01-FE
- Phụ thuộc: P8-C
- Đầu ra: Workspace/team roles, usage limits và gói dịch vụ UI.
- Nghiệm thu: Vai trò Viewer không thấy thao tác sửa; backend là nguồn quyền thật.

## P8-02-FE
- Phụ thuộc: P8-C, P8-01-FE
- Đầu ra: Billing UI/credit ledger mô phỏng và trạng thái webhook.
- Nghiệm thu: Nhãn simulation; balance không âm; không thu tiền thật.

## P8-03-FE
- Phụ thuộc: P8-C, P8-02-FE
- Đầu ra: Worker Monitor, health, pause/drain và trạng thái backup.
- Nghiệm thu: Worker offline/lease expiry hiển thị rõ; hành động cần quyền.

## P8-04-FE
- Phụ thuộc: P8-C, P8-03-FE
- Đầu ra: Integration settings, NextAI optional, marketplace placeholder gated.
- Nghiệm thu: Standalone hoạt động khi NextAI offline; feature chưa có nhãn unavailable.
