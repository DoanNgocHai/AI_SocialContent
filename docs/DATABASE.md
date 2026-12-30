> Cập nhật P1 ngày 24/12/2026. Xem [runtime đã kiểm tra](../docs/P1_LOCAL.md) và [giới hạn](../reports/P1.md). Các mô tả chưa có ứng dụng bên dưới thuộc thời điểm phát hành starter v3.

## P1.1 · StudioRun

Migration 202612290021_studio_runs chỉ thêm bảng. Khóa chính workspaceId, actorId (membership), runId. Khóa ngoại workspaceId và itemId nối PlannedItem, giữ khi chuyển thùng rác, xóa theo khi xóa hẳn. Chỉ mục workspaceId, itemId, startedAt phục vụ tra cứu theo dự án. version là phiên bản PlannedItem. skillId và skillRevision là tham chiếu lịch sử do API kiểm tra. STARTED chuyển sang SUCCEEDED hoặc mã lỗi chuẩn, có thời gian, số token nếu nhận được. Khi quay lui ứng dụng, giữ bảng để bảo toàn lịch sử.

# Mô hình quan hệ đề xuất

## 29/12/2026 · Thùng rác Studio

Migration 202612290020_studio_trash thêm PlannedItem.studioDeletedAt mặc định null và studioRevision mặc định 0. Đọc trong cùng truy vấn theo workspace và quyền kênh của Planner. Khóa chính workspaceId, id phục vụ cập nhật một dự án. Không đổi khóa ngoại hoặc thêm index vì không truy vấn riêng theo thời điểm xóa. Thao tác xóa mềm và khôi phục tăng studioRevision, giữ nguyên version, các bản dựng, tài nguyên và lịch. Phục hồi một dự án bằng restoreProject. Nếu phải quay lui ứng dụng, giữ hai cột bổ sung để không mất trạng thái.

## 29/12/2026 · Quy tắc sản xuất theo mẫu

202612290019_production_rules thêm cột JSONB production cho VideoSkillRevision, cho phép NULL để đọc bản cũ. Không đổi khóa hoặc cập nhật hàng cũ. Đã kiểm tra trong schema thử với mẫu cũ trước và sau rollback savepoint. Khi phục hồi, giữ cột và dùng bản đọc được production trong storyboard.

## 29/12/2026 · Thư viện Video Skills

202612290018_video_skills thêm VideoSkillRevision với khóa (workspaceId, skillId, revision), authorId là mã membership. VideoSkillDefault dùng (workspaceId, channelId) và hai khóa ngoại cùng workspace tới Channel và bản mẫu. Ghi tuần tự theo khóa hàng Workspace. Đã thử chuỗi migration trong schema riêng, giữ workspace mẫu qua migration 018 và rollback về savepoint. Giữ hai bảng khi phục hồi ứng dụng, cần bản đọc được skills.source trước khi sửa board mới.

## 29/12/2026 · S11–S12 · Clip và xuất MP4 dọc

Migration 202612290017_board_export thêm BoardClip, khóa chính (workspaceId, itemId, digest) và FK tới PlannedItem. BoardExport dùng (workspaceId, itemId, revision, itemVersion) làm khóa chính, FK tới BoardRevision. Xóa theo cha. Dữ liệu cũ không cần chuyển đổi. Giữ bảng khi quay lại mã cũ và tránh ghi bằng bản không hiểu clipDigest. Phục hồi bằng snapshot đồng bộ. Tệp xuất và clip ở PostgreSQL, chưa có quy tắc thu hồi tệp cũ.

## 29/12/2026 · S10 · Bản thu theo shot

Migration 202612290016_board_voice thêm BoardVoice. Khóa chính (workspaceId, itemId, digest) phục vụ truy vấn một hoặc nhiều bản thu của dự án. Khóa ngoại (workspaceId, itemId) tới PlannedItem xóa theo dự án. CHECK ràng buộc số byte chẵn, giới hạn và thời lượng. BoardRevision chỉ giữ voiceDigest. Gỡ bản thu khỏi bản nháp không xóa tệp lịch sử. Chưa thu hồi tệp tải lên rồi bỏ nháp. Khi cần phục hồi, giữ bảng và dùng bản ứng dụng đọc được voiceDigest, hoặc phục hồi từ snapshot đồng bộ trước thay đổi. Không xóa bảng khi còn revision dùng tệp.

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
