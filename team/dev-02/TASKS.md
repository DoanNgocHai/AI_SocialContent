# DEV 2 — Backend & AI Infrastructure

Danh sách đọc; trạng thái chỉ ghi vào status.json của vai trò này. Không chọn việc của vai trò khác.

## P1-C
- Phụ thuộc: Không
- Đầu ra: Contract freeze: Auth/session, workspace, membership, roles, health, API error envelope, pagination, fixtures. Propose API/schema and versioned mock examples; Dev1 + Tech Lead review.
- Nghiệm thu: PR approved by Dev1 and designated integration owner; schema/examples validated; shared contract version recorded before parallel work.

## P1-01-BE
- Phụ thuộc: P1-C
- Đầu ra: Khởi tạo pnpm/Turborepo, manifests, API NestJS và shared config. Chỉ Dev2 sửa lockfile.
- Nghiệm thu: Checkout sạch install frozen và build API; endpoint health trả 200; commit baseline dùng cho Dev1.

## P1-02-BE
- Phụ thuộc: P1-C, P1-01-BE
- Đầu ra: Compose PostgreSQL, Redis, API, BullMQ worker; health/readiness và volume.
- Nghiệm thu: Restart Compose giữ dữ liệu; readiness phản ánh DB/Redis; worker nhận một job giả.

## P1-03-BE
- Phụ thuộc: P1-C, P1-02-BE
- Đầu ra: Auth, User/Workspace/Membership, Prisma migration, RBAC API và worker.
- Nghiệm thu: T02: API và worker từ chối truy cập chéo tenant; migration chạy trên DB tạm.

## P1-04-BE
- Phụ thuộc: P1-C, P1-03-BE
- Đầu ra: CI scripts build/lint/typecheck/test, config env mẫu, DB CI, secret filtering.
- Nghiệm thu: Checkout sạch chạy kiểm tra CI; không hardcode secret và không gọi external.

## P2-C
- Phụ thuộc: P1-G
- Đầu ra: Contract freeze: Brand/Group/Channel/Connection, capability, sync, slot/delivery, idempotency. Propose API/schema and versioned mock examples; Dev1 + Tech Lead review.
- Nghiệm thu: PR approved by Dev1 and designated integration owner; schema/examples validated; shared contract version recorded before parallel work.

## P2-01-BE
- Phụ thuộc: P2-C
- Đầu ra: CRUD và relation tenant-safe, pagination, audit và quyền.
- Nghiệm thu: Test create/update/delete theo vai trò; group không chứa channel tenant khác.

## P2-02-BE
- Phụ thuộc: P2-C, P2-01-BE
- Đầu ra: Connector interface + fake Facebook/TikTok/YouTube, capability matrix, ghi kết nối.
- Nghiệm thu: Contract tests cho 3 mock adapter; thiếu quyền chặn tác vụ; chưa gọi thật.

## P2-03-BE
- Phụ thuộc: P2-C, P2-02-BE
- Đầu ra: Channel sync, thay đổi nhóm, pause và mapping external metadata.
- Nghiệm thu: Đồng bộ idempotent; pause chặn gửi mới; không expose token.

## P2-04-BE
- Phụ thuộc: P2-C, P2-03-BE
- Đầu ra: Delivery/outbox/scheduler và adapter upload mock; idempotency/đối soát.
- Nghiệm thu: T07: 27 thành công giữ nguyên, 2 retry, 1 UNKNOWN không gửi lại.

## P3-C
- Phụ thuộc: P2-G
- Đầu ra: Contract freeze: Provider/Model/Quota/Budget, campaign/plan, Content, Scene/Skill. Propose API/schema and versioned mock examples; Dev1 + Tech Lead review.
- Nghiệm thu: PR approved by Dev1 and designated integration owner; schema/examples validated; shared contract version recorded before parallel work.

## P3-01-BE
- Phụ thuộc: P3-C
- Đầu ra: Gateway mock, registry, quota reservation và usage ledger.
- Nghiệm thu: Ledger idempotent; tranh budget chỉ một giữ chỗ thành công.

## P3-02-BE
- Phụ thuộc: P3-C, P3-01-BE
- Đầu ra: Router capability, cost policy, Claude adapter interface, fallback giới hạn.
- Nghiệm thu: T04/T09: 0 paid call trong Free Only; 429/chưa rõ giá thành WAITING_QUOTA/config.

## P3-03-BE
- Phụ thuộc: P3-C, P3-02-BE
- Đầu ra: Campaign planner và slot idempotent; tạo content/delivery dự kiến, timezone.
- Nghiệm thu: T03: 30 content, 90 đích, replay key không trùng.

## P3-04-BE
- Phụ thuộc: P3-C, P3-03-BE
- Đầu ra: Skill engine cơ bản, schema split scenes, checkpoint, input hash.
- Nghiệm thu: Tổng duration đúng target; invalid JSON reject; pin skill version.

## P4-C
- Phụ thuộc: P3-G
- Đầu ra: Contract freeze: Revision/Asset/RenderRun/Approval/Delivery, SSE events and E2E fixture. Propose API/schema and versioned mock examples; Dev1 + Tech Lead review.
- Nghiệm thu: PR approved by Dev1 and designated integration owner; schema/examples validated; shared contract version recorded before parallel work.

## P4-01-BE
- Phụ thuộc: P4-C
- Đầu ra: Revision bất biến, scene/asset CRUD, dependency invalidation.
- Nghiệm thu: Chỉ invalidation scene sửa và bước kế tiếp; optimistic version conflict 409.

## P4-02-BE
- Phụ thuộc: P4-C, P4-01-BE
- Đầu ra: Render worker FFmpeg ghép asset có quyền, phụ đề, audio có sẵn; ffprobe.
- Nghiệm thu: T05: 9:16, 60s sai số <=1 frame, retry không dựng lại cảnh không đổi.

## P4-03-BE
- Phụ thuộc: P4-C, P4-02-BE
- Đầu ra: Approval/revision binding; scheduler recheck, audit, hard publishing gate.
- Nghiệm thu: T06: revision cũ không gửi mới, bản mới cần duyệt; duplicate không gửi.

## P4-04-BE
- Phụ thuộc: P4-C, P4-03-BE
- Đầu ra: Chạy backend E2E với FFmpeg và connector mock; chuẩn bị connector thật đã cấp quyền.
- Nghiệm thu: T03–T07, T12 tách riêng mock và real; thiếu quyền ghi BLOCKED.

## P5-C
- Phụ thuộc: P4-G
- Đầu ra: Contract freeze: Workflow version/run/step, typed ports, retry/lease/stop, buffer. Propose API/schema and versioned mock examples; Dev1 + Tech Lead review.
- Nghiệm thu: PR approved by Dev1 and designated integration owner; schema/examples validated; shared contract version recorded before parallel work.

## P5-01-BE
- Phụ thuộc: P5-C
- Đầu ra: WorkflowVersion schema, DAG validation, typed ports và run creation.
- Nghiệm thu: Từ chối node trùng, cycle, incompatible ports; pin phiên bản.

## P5-02-BE
- Phụ thuộc: P5-C, P5-01-BE
- Đầu ra: Subworkflow, leases, bounded retry, checkpoint và recovery.
- Nghiệm thu: Worker kill/restart không double effect; retry bounded; recursion bị chặn.

## P5-03-BE
- Phụ thuộc: P5-C, P5-02-BE
- Đầu ra: Rolling buffer 7 ngày, reserve slots, quota wait, adaptive priority.
- Nghiệm thu: Mô phỏng hết quota và restart; không tạo slot trùng.

## P5-04-BE
- Phụ thuộc: P5-C, P5-03-BE
- Đầu ra: Policy rules, emergency stop, Skill versions permissioned.
- Nghiệm thu: T08/T09: chặn lần gửi mới sau stop; budget hard cap.

## P6-C
- Phụ thuộc: P5-G
- Đầu ra: Contract freeze: Metric snapshots, comparison cohorts, recommendations, cost and memory. Propose API/schema and versioned mock examples; Dev1 + Tech Lead review.
- Nghiệm thu: PR approved by Dev1 and designated integration owner; schema/examples validated; shared contract version recorded before parallel work.

## P6-01-BE
- Phụ thuộc: P6-C
- Đầu ra: MetricSnapshot ingest, source timestamp, dedupe, import mock.
- Nghiệm thu: Dữ liệu thiếu không biến 0; snapshot idempotent, tenant safe.

## P6-02-BE
- Phụ thuộc: P6-C, P6-01-BE
- Đầu ra: Cohort baseline, growth signals, min sample and confidence.
- Nghiệm thu: Fixture video outlier được gắn cờ; không suy nguyên nhân từ tương quan.

## P6-03-BE
- Phụ thuộc: P6-C, P6-02-BE
- Đầu ra: Recommendation evidence, decision, bounded plan adjustment.
- Nghiệm thu: Gợi ý traceable; rejected không sửa campaign, approved chỉ sửa slot chưa khoá.

## P6-04-BE
- Phụ thuộc: P6-C, P6-03-BE
- Đầu ra: Cost aggregation, Channel Memory isolated, ROI data availability.
- Nghiệm thu: T02: tenant isolation; tổng ledger khớp; missing revenue không giả.

## P7-C
- Phụ thuộc: P6-G
- Đầu ra: Contract freeze: Brand kit, character, timeline edits, localization lineage, batch edit. Propose API/schema and versioned mock examples; Dev1 + Tech Lead review.
- Nghiệm thu: PR approved by Dev1 and designated integration owner; schema/examples validated; shared contract version recorded before parallel work.

## P7-01-BE
- Phụ thuộc: P7-C
- Đầu ra: Asset metadata, rights, retention, reference permissions.
- Nghiệm thu: Cross-tenant asset denied; protected references không cleanup.

## P7-02-BE
- Phụ thuộc: P7-C, P7-01-BE
- Đầu ra: Timeline version schema, edit commands, deterministic rerender.
- Nghiệm thu: Unsupported edit reject; undo tạo revision, không đổi bản cũ.

## P7-03-BE
- Phụ thuộc: P7-C, P7-02-BE
- Đầu ra: Localization adapter mock, subtitle/voice artifact lineage, timing validation.
- Nghiệm thu: Variant giữ liên kết nguồn; duration validation; không clone voice trái quyền.

## P7-04-BE
- Phụ thuộc: P7-C, P7-03-BE
- Đầu ra: Versioned batch changes, partial failure, approvals invalidation.
- Nghiệm thu: Item lỗi không rollback item thành công; idempotent, không đăng bản chưa duyệt.

## P8-C
- Phụ thuộc: P7-G
- Đầu ra: Contract freeze: Plan/credit, worker/backup read model, NextAI adapter, publishing templates. Propose API/schema and versioned mock examples; Dev1 + Tech Lead review.
- Nghiệm thu: PR approved by Dev1 and designated integration owner; schema/examples validated; shared contract version recorded before parallel work.

## P8-01-BE
- Phụ thuộc: P8-C
- Đầu ra: Tenant isolation, RBAC, plan limits and tests.
- Nghiệm thu: T02 và quota plan; không vượt quyền qua ID tùy ý.

## P8-02-BE
- Phụ thuộc: P8-C, P8-01-BE
- Đầu ra: Credit ledger, idempotent mock payment webhook, reservation.
- Nghiệm thu: Webhook replay không cộng credit đôi; no charge thật.

## P8-03-BE
- Phụ thuộc: P8-C, P8-02-BE
- Đầu ra: Worker pools, lease reclaim, backup/restore rehearsal.
- Nghiệm thu: Restart/mất worker và restore test DB tạm; no duplicate publish.

## P8-04-BE
- Phụ thuộc: P8-C, P8-03-BE
- Đầu ra: NextAI adapter interface, mock SSO/billing, template isolation.
- Nghiệm thu: T11 standalone pass; không giả xác minh SDK thật; package docs.
