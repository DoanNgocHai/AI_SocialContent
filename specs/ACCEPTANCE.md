# Checklist bàn giao theo task

Dùng cùng team/tasks.json. Mỗi hàng là một ticket. Các bước nhỏ bên dưới không thay đổi ID, quyền hoặc trạng thái. Phần triển khai và tiêu chí gốc được giữ nguyên.

## P1-C · dev-02

Phụ thuộc không có

- [ ] Contract freeze: Auth/session, workspace, membership, roles, health, API error envelope, pagination, fixtures. Propose API/schema and versioned mock examples; Dev1 + Tech Lead review.
- [ ] PR approved by Dev1 and designated integration owner; schema/examples validated; shared contract version recorded before parallel work.
- [ ] Ghi lệnh kiểm tra hợp đồng hoặc tích hợp và kết quả lỗi dự kiến.

## P1-01-BE · dev-02

Phụ thuộc P1-C

- [ ] Khởi tạo pnpm/Turborepo, manifests, API NestJS và shared config. Chỉ Dev2 sửa lockfile.
- [ ] Checkout sạch install frozen và build API; endpoint health trả 200; commit baseline dùng cho Dev1.
- [ ] Ghi lệnh kiểm tra hợp đồng hoặc tích hợp và kết quả lỗi dự kiến.

## P1-01-FE · dev-01

Phụ thuộc P1-C, P1-01-BE

- [ ] Tạo app web Next.js, layout, route placeholder, theme và cấu hình localhost theo manifest root.
- [ ] Web build độc lập; truy cập Dashboard và trạng thái backend offline.
- [ ] Ghi bằng chứng giao diện và trạng thái lỗi hoặc kiểm tra hợp đồng mock.

## P1-02-BE · dev-02

Phụ thuộc P1-C, P1-01-BE

- [ ] Compose PostgreSQL, Redis, API, BullMQ worker; health/readiness và volume.
- [ ] Restart Compose giữ dữ liệu; readiness phản ánh DB/Redis; worker nhận một job giả.
- [ ] Ghi lệnh kiểm tra hợp đồng hoặc tích hợp và kết quả lỗi dự kiến.

## P1-02-FE · dev-01

Phụ thuộc P1-C, P1-01-FE, P1-01-BE

- [ ] Xây trang trạng thái hệ thống, lỗi kết nối và skeleton tải dữ liệu.
- [ ] Hiển thị ready/degraded/offline, retry không reload toàn trang.
- [ ] Ghi bằng chứng giao diện và trạng thái lỗi hoặc kiểm tra hợp đồng mock.

## P1-03-BE · dev-02

Phụ thuộc P1-C, P1-02-BE

- [ ] Auth, User/Workspace/Membership, Prisma migration, RBAC API và worker.
- [ ] T02: API và worker từ chối truy cập chéo tenant; migration chạy trên DB tạm.
- [ ] Ghi lệnh kiểm tra hợp đồng hoặc tích hợp và kết quả lỗi dự kiến.

## P1-03-FE · dev-01

Phụ thuộc P1-C, P1-02-FE, P1-01-BE

- [ ] Xây đăng nhập, chọn workspace, switch workspace và trang thiếu quyền.
- [ ] Mock hai workspace: chuyển workspace không giữ cache cũ; 403 không lộ dữ liệu.
- [ ] Ghi bằng chứng giao diện và trạng thái lỗi hoặc kiểm tra hợp đồng mock.

## P1-04-BE · dev-02

Phụ thuộc P1-C, P1-03-BE

- [ ] CI scripts build/lint/typecheck/test, config env mẫu, DB CI, secret filtering.
- [ ] Checkout sạch chạy kiểm tra CI; không hardcode secret và không gọi external.
- [ ] Ghi lệnh kiểm tra hợp đồng hoặc tích hợp và kết quả lỗi dự kiến.

## P1-04-FE · dev-01

Phụ thuộc P1-C, P1-03-FE, P1-01-BE

- [ ] Design tokens, sidebar, responsive, command palette và kiểm thử giao diện P1.
- [ ] Không tràn ở 390/768/1440px, light/dark, keyboard focus.
- [ ] Ghi bằng chứng giao diện và trạng thái lỗi hoặc kiểm tra hợp đồng mock.

## P1-G · tech-lead

Phụ thuộc P1-C, P1-01-BE, P1-01-FE, P1-02-BE, P1-02-FE, P1-03-BE, P1-03-FE, P1-04-BE, P1-04-FE

- [ ] Integration gate Foundation: review contract compatibility, merge and run real FE+BE using mock external adapters.
- [ ] All prerequisites DONE, integrated commit and exact commands/results recorded in report; security/tenant/cost checks passed; real external verification separate; owner approves phase gate.
- [ ] Đính kèm báo cáo gate, commit và các hạng mục chưa xác minh.

## P2-C · dev-02

Phụ thuộc P1-G

- [ ] Contract freeze: Brand/Group/Channel/Connection, capability, sync, slot/delivery, idempotency. Propose API/schema and versioned mock examples; Dev1 + Tech Lead review.
- [ ] PR approved by Dev1 and designated integration owner; schema/examples validated; shared contract version recorded before parallel work.
- [ ] Ghi lệnh kiểm tra hợp đồng hoặc tích hợp và kết quả lỗi dự kiến.

## P2-01-BE · dev-02

Phụ thuộc P2-C

- [ ] CRUD và relation tenant-safe, pagination, audit và quyền.
- [ ] Test create/update/delete theo vai trò; group không chứa channel tenant khác.
- [ ] Ghi lệnh kiểm tra hợp đồng hoặc tích hợp và kết quả lỗi dự kiến.

## P2-01-FE · dev-01

Phụ thuộc P2-C

- [ ] Danh sách, form CRUD brand, nhóm, account, channel; lọc và tìm kiếm.
- [ ] Mock create/edit/delete, validate bắt buộc, hiển thị 403/409.
- [ ] Ghi bằng chứng giao diện và trạng thái lỗi hoặc kiểm tra hợp đồng mock.

## P2-02-BE · dev-02

Phụ thuộc P2-C, P2-01-BE

- [ ] Connector interface + fake Facebook/TikTok/YouTube, capability matrix, ghi kết nối.
- [ ] Contract tests cho 3 mock adapter; thiếu quyền chặn tác vụ; chưa gọi thật.
- [ ] Ghi lệnh kiểm tra hợp đồng hoặc tích hợp và kết quả lỗi dự kiến.

## P2-02-FE · dev-01

Phụ thuộc P2-C, P2-01-FE

- [ ] Màn hình kết nối 3 nền tảng, trạng thái quyền và lỗi, hướng dẫn thủ công.
- [ ] Mock OAuth success/expired/denied; không hiển thị Connect thật khi chưa hỗ trợ.
- [ ] Ghi bằng chứng giao diện và trạng thái lỗi hoặc kiểm tra hợp đồng mock.

## P2-03-BE · dev-02

Phụ thuộc P2-C, P2-02-BE

- [ ] Channel sync, thay đổi nhóm, pause và mapping external metadata.
- [ ] Đồng bộ idempotent; pause chặn gửi mới; không expose token.
- [ ] Ghi lệnh kiểm tra hợp đồng hoặc tích hợp và kết quả lỗi dự kiến.

## P2-03-FE · dev-01

Phụ thuộc P2-C, P2-02-FE

- [ ] Channel Map + Table view, đổi nhóm, pause và đồng bộ mock.
- [ ] Node mở đúng channel; lọc và trạng thái đồng bộ cùng nguồn.
- [ ] Ghi bằng chứng giao diện và trạng thái lỗi hoặc kiểm tra hợp đồng mock.

## P2-04-BE · dev-02

Phụ thuộc P2-C, P2-03-BE

- [ ] Delivery/outbox/scheduler và adapter upload mock; idempotency/đối soát.
- [ ] T07: 27 thành công giữ nguyên, 2 retry, 1 UNKNOWN không gửi lại.
- [ ] Ghi lệnh kiểm tra hợp đồng hoặc tích hợp và kết quả lỗi dự kiến.

## P2-04-FE · dev-01

Phụ thuộc P2-C, P2-03-FE

- [ ] Publishing Center, upload metadata, lịch hàng loạt, bảng kết quả từng đích.
- [ ] Hiển thị thành công/thất bại/unknown riêng; không gửi lại tất cả.
- [ ] Ghi bằng chứng giao diện và trạng thái lỗi hoặc kiểm tra hợp đồng mock.

## P2-G · tech-lead

Phụ thuộc P2-C, P2-01-BE, P2-01-FE, P2-02-BE, P2-02-FE, P2-03-BE, P2-03-FE, P2-04-BE, P2-04-FE

- [ ] Integration gate Channel Management: review contract compatibility, merge and run real FE+BE using mock external adapters.
- [ ] All prerequisites DONE, integrated commit and exact commands/results recorded in report; security/tenant/cost checks passed; real external verification separate; owner approves phase gate.
- [ ] Đính kèm báo cáo gate, commit và các hạng mục chưa xác minh.

## P3-C · dev-02

Phụ thuộc P2-G

- [ ] Contract freeze: Provider/Model/Quota/Budget, campaign/plan, Content, Scene/Skill. Propose API/schema and versioned mock examples; Dev1 + Tech Lead review.
- [ ] PR approved by Dev1 and designated integration owner; schema/examples validated; shared contract version recorded before parallel work.
- [ ] Ghi lệnh kiểm tra hợp đồng hoặc tích hợp và kết quả lỗi dự kiến.

## P3-01-BE · dev-02

Phụ thuộc P3-C

- [ ] Gateway mock, registry, quota reservation và usage ledger.
- [ ] Ledger idempotent; tranh budget chỉ một giữ chỗ thành công.
- [ ] Ghi lệnh kiểm tra hợp đồng hoặc tích hợp và kết quả lỗi dự kiến.

## P3-01-FE · dev-01

Phụ thuộc P3-C

- [ ] AI Providers/Resource dashboard, cấu hình model và hạn mức, log định tuyến.
- [ ] Hiển thị 'ước tính' và 'không rõ' khác 0; secret không hiện từ API.
- [ ] Ghi bằng chứng giao diện và trạng thái lỗi hoặc kiểm tra hợp đồng mock.

## P3-02-BE · dev-02

Phụ thuộc P3-C, P3-01-BE

- [ ] Router capability, cost policy, Claude adapter interface, fallback giới hạn.
- [ ] T04/T09: 0 paid call trong Free Only; 429/chưa rõ giá thành WAITING_QUOTA/config.
- [ ] Ghi lệnh kiểm tra hợp đồng hoặc tích hợp và kết quả lỗi dự kiến.

## P3-02-FE · dev-01

Phụ thuộc P3-C, P3-01-FE

- [ ] Model Router UI: manual/auto, Free Only/First, Claude và reason/fallback.
- [ ] Free Only không cho bật route chưa xác minh miễn phí; chờ quota rõ ràng.
- [ ] Ghi bằng chứng giao diện và trạng thái lỗi hoặc kiểm tra hợp đồng mock.

## P3-03-BE · dev-02

Phụ thuộc P3-C, P3-02-BE

- [ ] Campaign planner và slot idempotent; tạo content/delivery dự kiến, timezone.
- [ ] T03: 30 content, 90 đích, replay key không trùng.
- [ ] Ghi lệnh kiểm tra hợp đồng hoặc tích hợp và kết quả lỗi dự kiến.

## P3-03-FE · dev-01

Phụ thuộc P3-C, P3-02-FE

- [ ] Wizard từng câu, campaign 7/14/30 ngày, preview kế hoạch và content planner.
- [ ] Fixture nấu ăn: preview 30 content và 90 deliveries, sửa trước khi duyệt.
- [ ] Ghi bằng chứng giao diện và trạng thái lỗi hoặc kiểm tra hợp đồng mock.

## P3-04-BE · dev-02

Phụ thuộc P3-C, P3-03-BE

- [ ] Skill engine cơ bản, schema split scenes, checkpoint, input hash.
- [ ] Tổng duration đúng target; invalid JSON reject; pin skill version.
- [ ] Ghi lệnh kiểm tra hợp đồng hoặc tích hợp và kết quả lỗi dự kiến.

## P3-04-FE · dev-01

Phụ thuộc P3-C, P3-03-FE

- [ ] Script editor + scene preview, prompt, Skill chọn phiên bản, chạy lại một cảnh.
- [ ] JSON lỗi có thông báo, chỉnh prompt không mất bản cũ.
- [ ] Ghi bằng chứng giao diện và trạng thái lỗi hoặc kiểm tra hợp đồng mock.

## P3-G · tech-lead

Phụ thuộc P3-C, P3-01-BE, P3-01-FE, P3-02-BE, P3-02-FE, P3-03-BE, P3-03-FE, P3-04-BE, P3-04-FE

- [ ] Integration gate AI Content Factory: review contract compatibility, merge and run real FE+BE using mock external adapters.
- [ ] All prerequisites DONE, integrated commit and exact commands/results recorded in report; security/tenant/cost checks passed; real external verification separate; owner approves phase gate.
- [ ] Đính kèm báo cáo gate, commit và các hạng mục chưa xác minh.

## P4-C · dev-02

Phụ thuộc P3-G

- [ ] Contract freeze: Revision/Asset/RenderRun/Approval/Delivery, SSE events and E2E fixture. Propose API/schema and versioned mock examples; Dev1 + Tech Lead review.
- [ ] PR approved by Dev1 and designated integration owner; schema/examples validated; shared contract version recorded before parallel work.
- [ ] Ghi lệnh kiểm tra hợp đồng hoặc tích hợp và kết quả lỗi dự kiến.

## P4-01-BE · dev-02

Phụ thuộc P4-C

- [ ] Revision bất biến, scene/asset CRUD, dependency invalidation.
- [ ] Chỉ invalidation scene sửa và bước kế tiếp; optimistic version conflict 409.
- [ ] Ghi lệnh kiểm tra hợp đồng hoặc tích hợp và kết quả lỗi dự kiến.

## P4-01-FE · dev-01

Phụ thuộc P4-C

- [ ] Storyboard editor, kéo thứ tự, chọn asset, revision history.
- [ ] Sửa scene tạo revision mới; không ghi đè dữ liệu đã duyệt.
- [ ] Ghi bằng chứng giao diện và trạng thái lỗi hoặc kiểm tra hợp đồng mock.

## P4-02-BE · dev-02

Phụ thuộc P4-C, P4-01-BE

- [ ] Render worker FFmpeg ghép asset có quyền, phụ đề, audio có sẵn; ffprobe.
- [ ] T05: 9:16, 60s sai số <=1 frame, retry không dựng lại cảnh không đổi.
- [ ] Ghi lệnh kiểm tra hợp đồng hoặc tích hợp và kết quả lỗi dự kiến.

## P4-02-FE · dev-01

Phụ thuộc P4-C, P4-01-FE

- [ ] Preview player, progress SSE/polling, retry render và file lỗi.
- [ ] Mock queued/running/failed/succeeded; link tải artifact khi sẵn sàng.
- [ ] Ghi bằng chứng giao diện và trạng thái lỗi hoặc kiểm tra hợp đồng mock.

## P4-03-BE · dev-02

Phụ thuộc P4-C, P4-02-BE

- [ ] Approval/revision binding; scheduler recheck, audit, hard publishing gate.
- [ ] T06: revision cũ không gửi mới, bản mới cần duyệt; duplicate không gửi.
- [ ] Ghi lệnh kiểm tra hợp đồng hoặc tích hợp và kết quả lỗi dự kiến.

## P4-03-FE · dev-01

Phụ thuộc P4-C, P4-02-FE

- [ ] Approval Center, duyệt hàng loạt theo revision, lịch chặn khi chỉnh sửa.
- [ ] Duyệt rồi sửa: hiển thị cần duyệt lại; không hiển thị 'đã đăng' giả.
- [ ] Ghi bằng chứng giao diện và trạng thái lỗi hoặc kiểm tra hợp đồng mock.

## P4-04-BE · dev-02

Phụ thuộc P4-C, P4-03-BE

- [ ] Chạy backend E2E với FFmpeg và connector mock; chuẩn bị connector thật đã cấp quyền.
- [ ] T03–T07, T12 tách riêng mock và real; thiếu quyền ghi BLOCKED.
- [ ] Ghi lệnh kiểm tra hợp đồng hoặc tích hợp và kết quả lỗi dự kiến.

## P4-04-FE · dev-01

Phụ thuộc P4-C, P4-03-FE

- [ ] Luồng E2E: wizard → storyboard → render → approval → schedule → analytics placeholder.
- [ ] Playwright/mock flow 3 kích thước và keyboard; rõ Simulation/Real.
- [ ] Ghi bằng chứng giao diện và trạng thái lỗi hoặc kiểm tra hợp đồng mock.

## P4-G · tech-lead

Phụ thuộc P4-C, P4-01-BE, P4-01-FE, P4-02-BE, P4-02-FE, P4-03-BE, P4-03-FE, P4-04-BE, P4-04-FE

- [ ] Integration gate Video Production: review contract compatibility, merge and run real FE+BE using mock external adapters.
- [ ] All prerequisites DONE, integrated commit and exact commands/results recorded in report; security/tenant/cost checks passed; real external verification separate; owner approves phase gate.
- [ ] Đính kèm báo cáo gate, commit và các hạng mục chưa xác minh.

## P5-C · dev-02

Phụ thuộc P4-G

- [ ] Contract freeze: Workflow version/run/step, typed ports, retry/lease/stop, buffer. Propose API/schema and versioned mock examples; Dev1 + Tech Lead review.
- [ ] PR approved by Dev1 and designated integration owner; schema/examples validated; shared contract version recorded before parallel work.
- [ ] Ghi lệnh kiểm tra hợp đồng hoặc tích hợp và kết quả lỗi dự kiến.

## P5-01-BE · dev-02

Phụ thuộc P5-C

- [ ] WorkflowVersion schema, DAG validation, typed ports và run creation.
- [ ] Từ chối node trùng, cycle, incompatible ports; pin phiên bản.
- [ ] Ghi lệnh kiểm tra hợp đồng hoặc tích hợp và kết quả lỗi dự kiến.

## P5-01-FE · dev-01

Phụ thuộc P5-C

- [ ] Visual Workflow Builder React Flow, node config và cổng kết nối.
- [ ] Ngăn cạnh sai kiểu, chu trình; render graph đã lưu.
- [ ] Ghi bằng chứng giao diện và trạng thái lỗi hoặc kiểm tra hợp đồng mock.

## P5-02-BE · dev-02

Phụ thuộc P5-C, P5-01-BE

- [ ] Subworkflow, leases, bounded retry, checkpoint và recovery.
- [ ] Worker kill/restart không double effect; retry bounded; recursion bị chặn.
- [ ] Ghi lệnh kiểm tra hợp đồng hoặc tích hợp và kết quả lỗi dự kiến.

## P5-02-FE · dev-01

Phụ thuộc P5-C, P5-01-FE

- [ ] Run timeline, log từng node, retry/resume và checkpoint preview.
- [ ] Chọn đúng node lỗi; phân biệt waiting/running/failed.
- [ ] Ghi bằng chứng giao diện và trạng thái lỗi hoặc kiểm tra hợp đồng mock.

## P5-03-BE · dev-02

Phụ thuộc P5-C, P5-02-BE

- [ ] Rolling buffer 7 ngày, reserve slots, quota wait, adaptive priority.
- [ ] Mô phỏng hết quota và restart; không tạo slot trùng.
- [ ] Ghi lệnh kiểm tra hợp đồng hoặc tích hợp và kết quả lỗi dự kiến.

## P5-03-FE · dev-01

Phụ thuộc P5-C, P5-02-FE

- [ ] Smart Scheduler view: buffer, quota, slot trống và điều chỉnh lịch.
- [ ] Hiển thị số ngày dự phòng và lý do chờ; cảnh báo trùng slot.
- [ ] Ghi bằng chứng giao diện và trạng thái lỗi hoặc kiểm tra hợp đồng mock.

## P5-04-BE · dev-02

Phụ thuộc P5-C, P5-03-BE

- [ ] Policy rules, emergency stop, Skill versions permissioned.
- [ ] T08/T09: chặn lần gửi mới sau stop; budget hard cap.
- [ ] Ghi lệnh kiểm tra hợp đồng hoặc tích hợp và kết quả lỗi dự kiến.

## P5-04-FE · dev-01

Phụ thuộc P5-C, P5-03-FE

- [ ] Autopilot control, conditional approval, emergency stop, Skill version UI.
- [ ] Xác nhận stop; hiện pending vs stopped; không hứa thu hồi bài đã gửi.
- [ ] Ghi bằng chứng giao diện và trạng thái lỗi hoặc kiểm tra hợp đồng mock.

## P5-G · tech-lead

Phụ thuộc P5-C, P5-01-BE, P5-01-FE, P5-02-BE, P5-02-FE, P5-03-BE, P5-03-FE, P5-04-BE, P5-04-FE

- [ ] Integration gate Automation: review contract compatibility, merge and run real FE+BE using mock external adapters.
- [ ] All prerequisites DONE, integrated commit and exact commands/results recorded in report; security/tenant/cost checks passed; real external verification separate; owner approves phase gate.
- [ ] Đính kèm báo cáo gate, commit và các hạng mục chưa xác minh.

## P6-C · dev-02

Phụ thuộc P5-G

- [ ] Contract freeze: Metric snapshots, comparison cohorts, recommendations, cost and memory. Propose API/schema and versioned mock examples; Dev1 + Tech Lead review.
- [ ] PR approved by Dev1 and designated integration owner; schema/examples validated; shared contract version recorded before parallel work.
- [ ] Ghi lệnh kiểm tra hợp đồng hoặc tích hợp và kết quả lỗi dự kiến.

## P6-01-BE · dev-02

Phụ thuộc P6-C

- [ ] MetricSnapshot ingest, source timestamp, dedupe, import mock.
- [ ] Dữ liệu thiếu không biến 0; snapshot idempotent, tenant safe.
- [ ] Ghi lệnh kiểm tra hợp đồng hoặc tích hợp và kết quả lỗi dự kiến.

## P6-01-FE · dev-01

Phụ thuộc P6-C

- [ ] Analytics dashboard, metric availability, bộ lọc và nguồn.
- [ ] Thiếu chỉ số hiển thị N/A, không vẽ bằng 0.
- [ ] Ghi bằng chứng giao diện và trạng thái lỗi hoặc kiểm tra hợp đồng mock.

## P6-02-BE · dev-02

Phụ thuộc P6-C, P6-01-BE

- [ ] Cohort baseline, growth signals, min sample and confidence.
- [ ] Fixture video outlier được gắn cờ; không suy nguyên nhân từ tương quan.
- [ ] Ghi lệnh kiểm tra hợp đồng hoặc tích hợp và kết quả lỗi dự kiến.

## P6-02-FE · dev-01

Phụ thuộc P6-C, P6-01-FE

- [ ] Viral Detector và bảng so sánh video cùng cửa sổ.
- [ ] So sánh cùng platform/age; số liệu mẫu có nhãn.
- [ ] Ghi bằng chứng giao diện và trạng thái lỗi hoặc kiểm tra hợp đồng mock.

## P6-03-BE · dev-02

Phụ thuộc P6-C, P6-02-BE

- [ ] Recommendation evidence, decision, bounded plan adjustment.
- [ ] Gợi ý traceable; rejected không sửa campaign, approved chỉ sửa slot chưa khoá.
- [ ] Ghi lệnh kiểm tra hợp đồng hoặc tích hợp và kết quả lỗi dự kiến.

## P6-03-FE · dev-01

Phụ thuộc P6-C, P6-02-FE

- [ ] Growth recommendation inbox, preview/chấp nhận/từ chối.
- [ ] Không tự thêm vào kế hoạch khi chưa cấp quyền.
- [ ] Ghi bằng chứng giao diện và trạng thái lỗi hoặc kiểm tra hợp đồng mock.

## P6-04-BE · dev-02

Phụ thuộc P6-C, P6-03-BE

- [ ] Cost aggregation, Channel Memory isolated, ROI data availability.
- [ ] T02: tenant isolation; tổng ledger khớp; missing revenue không giả.
- [ ] Ghi lệnh kiểm tra hợp đồng hoặc tích hợp và kết quả lỗi dự kiến.

## P6-04-FE · dev-01

Phụ thuộc P6-C, P6-03-FE

- [ ] Cost/ROI report, memory summaries và bộ lọc workspace.
- [ ] Số chi phí estimated/actual tách rõ; thiếu doanh thu N/A.
- [ ] Ghi bằng chứng giao diện và trạng thái lỗi hoặc kiểm tra hợp đồng mock.

## P6-G · tech-lead

Phụ thuộc P6-C, P6-01-BE, P6-01-FE, P6-02-BE, P6-02-FE, P6-03-BE, P6-03-FE, P6-04-BE, P6-04-FE

- [ ] Integration gate Growth & Optimization: review contract compatibility, merge and run real FE+BE using mock external adapters.
- [ ] All prerequisites DONE, integrated commit and exact commands/results recorded in report; security/tenant/cost checks passed; real external verification separate; owner approves phase gate.
- [ ] Đính kèm báo cáo gate, commit và các hạng mục chưa xác minh.

## P7-C · dev-02

Phụ thuộc P6-G

- [ ] Contract freeze: Brand kit, character, timeline edits, localization lineage, batch edit. Propose API/schema and versioned mock examples; Dev1 + Tech Lead review.
- [ ] PR approved by Dev1 and designated integration owner; schema/examples validated; shared contract version recorded before parallel work.
- [ ] Ghi lệnh kiểm tra hợp đồng hoặc tích hợp và kết quả lỗi dự kiến.

## P7-01-BE · dev-02

Phụ thuộc P7-C

- [ ] Asset metadata, rights, retention, reference permissions.
- [ ] Cross-tenant asset denied; protected references không cleanup.
- [ ] Ghi lệnh kiểm tra hợp đồng hoặc tích hợp và kết quả lỗi dự kiến.

## P7-01-FE · dev-01

Phụ thuộc P7-C

- [ ] Brand Kit và Character/Style/Asset Library.
- [ ] Tìm, chọn reference; trạng thái rights unknown chặn publish.
- [ ] Ghi bằng chứng giao diện và trạng thái lỗi hoặc kiểm tra hợp đồng mock.

## P7-02-BE · dev-02

Phụ thuộc P7-C, P7-01-BE

- [ ] Timeline version schema, edit commands, deterministic rerender.
- [ ] Unsupported edit reject; undo tạo revision, không đổi bản cũ.
- [ ] Ghi lệnh kiểm tra hợp đồng hoặc tích hợp và kết quả lỗi dự kiến.

## P7-02-FE · dev-01

Phụ thuộc P7-C, P7-01-FE

- [ ] Timeline editor, undo/redo và AI edit preview.
- [ ] Chỉnh clip/subtitle, undo, xem diff trước áp dụng.
- [ ] Ghi bằng chứng giao diện và trạng thái lỗi hoặc kiểm tra hợp đồng mock.

## P7-03-BE · dev-02

Phụ thuộc P7-C, P7-02-BE

- [ ] Localization adapter mock, subtitle/voice artifact lineage, timing validation.
- [ ] Variant giữ liên kết nguồn; duration validation; không clone voice trái quyền.
- [ ] Ghi lệnh kiểm tra hợp đồng hoặc tích hợp và kết quả lỗi dự kiến.

## P7-03-FE · dev-01

Phụ thuộc P7-C, P7-02-FE

- [ ] Localization setup, preview voice/subtitle variants.
- [ ] Hiện source/variant lineage và locale riêng.
- [ ] Ghi bằng chứng giao diện và trạng thái lỗi hoặc kiểm tra hợp đồng mock.

## P7-04-BE · dev-02

Phụ thuộc P7-C, P7-03-BE

- [ ] Versioned batch changes, partial failure, approvals invalidation.
- [ ] Item lỗi không rollback item thành công; idempotent, không đăng bản chưa duyệt.
- [ ] Ghi lệnh kiểm tra hợp đồng hoặc tích hợp và kết quả lỗi dự kiến.

## P7-04-FE · dev-01

Phụ thuộc P7-C, P7-03-FE

- [ ] Batch Edit chọn nhiều video, xem tác động và duyệt lại.
- [ ] Preview item-level changes; xác nhận; báo kết quả từng item.
- [ ] Ghi bằng chứng giao diện và trạng thái lỗi hoặc kiểm tra hợp đồng mock.

## P7-G · tech-lead

Phụ thuộc P7-C, P7-01-BE, P7-01-FE, P7-02-BE, P7-02-FE, P7-03-BE, P7-03-FE, P7-04-BE, P7-04-FE

- [ ] Integration gate Advanced Creative Studio: review contract compatibility, merge and run real FE+BE using mock external adapters.
- [ ] All prerequisites DONE, integrated commit and exact commands/results recorded in report; security/tenant/cost checks passed; real external verification separate; owner approves phase gate.
- [ ] Đính kèm báo cáo gate, commit và các hạng mục chưa xác minh.

## P8-C · dev-02

Phụ thuộc P7-G

- [ ] Contract freeze: Plan/credit, worker/backup read model, NextAI adapter, publishing templates. Propose API/schema and versioned mock examples; Dev1 + Tech Lead review.
- [ ] PR approved by Dev1 and designated integration owner; schema/examples validated; shared contract version recorded before parallel work.
- [ ] Ghi lệnh kiểm tra hợp đồng hoặc tích hợp và kết quả lỗi dự kiến.

## P8-01-BE · dev-02

Phụ thuộc P8-C

- [ ] Tenant isolation, RBAC, plan limits and tests.
- [ ] T02 và quota plan; không vượt quyền qua ID tùy ý.
- [ ] Ghi lệnh kiểm tra hợp đồng hoặc tích hợp và kết quả lỗi dự kiến.

## P8-01-FE · dev-01

Phụ thuộc P8-C

- [ ] Workspace/team roles, usage limits và gói dịch vụ UI.
- [ ] Vai trò Viewer không thấy thao tác sửa; backend là nguồn quyền thật.
- [ ] Ghi bằng chứng giao diện và trạng thái lỗi hoặc kiểm tra hợp đồng mock.

## P8-02-BE · dev-02

Phụ thuộc P8-C, P8-01-BE

- [ ] Credit ledger, idempotent mock payment webhook, reservation.
- [ ] Webhook replay không cộng credit đôi; no charge thật.
- [ ] Ghi lệnh kiểm tra hợp đồng hoặc tích hợp và kết quả lỗi dự kiến.

## P8-02-FE · dev-01

Phụ thuộc P8-C, P8-01-FE

- [ ] Billing UI/credit ledger mô phỏng và trạng thái webhook.
- [ ] Nhãn simulation; balance không âm; không thu tiền thật.
- [ ] Ghi bằng chứng giao diện và trạng thái lỗi hoặc kiểm tra hợp đồng mock.

## P8-03-BE · dev-02

Phụ thuộc P8-C, P8-02-BE

- [ ] Worker pools, lease reclaim, backup/restore rehearsal.
- [ ] Restart/mất worker và restore test DB tạm; no duplicate publish.
- [ ] Ghi lệnh kiểm tra hợp đồng hoặc tích hợp và kết quả lỗi dự kiến.

## P8-03-FE · dev-01

Phụ thuộc P8-C, P8-02-FE

- [ ] Worker Monitor, health, pause/drain và trạng thái backup.
- [ ] Worker offline/lease expiry hiển thị rõ; hành động cần quyền.
- [ ] Ghi bằng chứng giao diện và trạng thái lỗi hoặc kiểm tra hợp đồng mock.

## P8-04-BE · dev-02

Phụ thuộc P8-C, P8-03-BE

- [ ] NextAI adapter interface, mock SSO/billing, template isolation.
- [ ] T11 standalone pass; không giả xác minh SDK thật; package docs.
- [ ] Ghi lệnh kiểm tra hợp đồng hoặc tích hợp và kết quả lỗi dự kiến.

## P8-04-FE · dev-01

Phụ thuộc P8-C, P8-03-FE

- [ ] Integration settings, NextAI optional, marketplace placeholder gated.
- [ ] Standalone hoạt động khi NextAI offline; feature chưa có nhãn unavailable.
- [ ] Ghi bằng chứng giao diện và trạng thái lỗi hoặc kiểm tra hợp đồng mock.

## P8-G · tech-lead

Phụ thuộc P8-C, P8-01-BE, P8-01-FE, P8-02-BE, P8-02-FE, P8-03-BE, P8-03-FE, P8-04-BE, P8-04-FE

- [ ] Integration gate SaaS & Expansion: review contract compatibility, merge and run real FE+BE using mock external adapters.
- [ ] All prerequisites DONE, integrated commit and exact commands/results recorded in report; security/tenant/cost checks passed; real external verification separate; owner approves phase gate.
- [ ] Đính kèm báo cáo gate, commit và các hạng mục chưa xác minh.
