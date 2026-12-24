> Cập nhật P1 ngày 24/12/2026. Xem [runtime đã kiểm tra](../docs/P1_LOCAL.md) và [giới hạn](../reports/P1.md). Các mô tả chưa có ứng dụng bên dưới thuộc thời điểm phát hành starter v3.

# Mô hình quan hệ đề xuất

Mỗi bảng nghiệp vụ mang workspace_id, id, created_at, updated_at. Dùng khóa ngoại ghép (workspace_id, id) cho liên kết nội bộ. Unique trong bảng dưới đây luôn bao gồm workspace_id trừ danh tính toàn cục.

| Cụm | Bảng và ràng buộc |
|---|---|
| Truy cập | User, Workspace, Membership unique(user_id, workspace_id), role |
| Tài khoản | Brand, ChannelGroup, ChannelGroupMember unique(group_id,channel_id), Connection(secret_ref, scopes, expires_at), Channel unique(platform,external_id) |
| Lập kế hoạch | Campaign(timezone, start_date, cadence, strategy), CampaignChannel, Content unique(campaign_id,slot,variant) |
| Sản xuất | Revision(content_id, version, status), Scene(revision_id, ordinal, duration_ms, prompt, input_hash), Asset(object_key, sha256, rights, retention), SceneAsset, Approval(revision_id, reviewer_id, decision) |
| Đăng | Delivery(revision_id, channel_id, slot_id, scheduled_at, status, external_id), unique(channel_id,slot_id). Attempt(delivery_id,number,outcome), Outbox(event_key unique,payload,processed_at) |
| AI | ProviderConnection, ModelCapability, QuotaWindow, BudgetReservation unique(run_id,node_id,attempt), UsageLedger unique(provider_event_id) |
| Thực thi | WorkflowVersion, SkillVersion, Run, StepRun unique(run_id,node_key,iteration), Checkpoint, AuditEvent |
| Phân tích | MetricSnapshot unique(delivery_id,source,observed_at), Recommendation(evidence,decision) |

Chỉ mục Delivery(status,scheduled_at), StepRun(status,lease_until), Content(campaign_id,slot). Khi sửa sau duyệt, tạo revision mới, khóa lượt chưa gửi cho đến khi được duyệt lại. Không thay đổi lịch sử đã đăng. Giữ bản lưu và thử phục hồi trước khi chuyển schema.

V2: xem [schema Prisma dự thảo](../specs/schema.prisma) và [ghi chú giới hạn](../specs/README.md). Chưa chạy Prisma validate hay migrate; P1-C/P1-03-BE xác minh version, constraints, migration và cross-tenant. Không coi draft là production schema. 
