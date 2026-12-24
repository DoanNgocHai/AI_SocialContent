# Screen / API handoff
Dùng fixture và OpenAPI draft; mỗi route lấy data từ client abstraction nội bộ. Loading, empty, error, permission denied, offline, simulation labels cho mọi async action. Button live disabled nếu chưa cấp quyền. Accessibility keyboard, focus, labels và 390/768/1440 px.
| Route đề xuất | Phase | Component chính | Dependency / tiêu chí |
|---|---|---|---|
| /login, /workspaces | P1 | SessionForm, WorkspaceSwitcher | session + membership; 403/401 |
| /dashboard | P1/P2 | AppShell, KPICards, HealthPanel | health, channels; N/A không 0 |
| /channels | P2 | ChannelTable, GroupFilter, CRUD dialog | channels/groups; list + cursor |
| /channels/map | P2 | ChannelMap canvas, detail drawer | same channel query as table |
| /accounts | P2 | ConnectionCards, CapabilityList | connector mock; expire/denied |
| /campaigns/new | P3 | Wizard, ScopePreview, CostPolicy | campaign fixture, 30/90 preview |
| /campaigns/[id] | P3 | PlannerCalendar, ContentList | plan + run polling, empty slots |
| /studio/[id] | P3/P4 | SceneCard, PromptEditor, Preview, RevisionHistory | scene patch + render run; stale version 409 |
| /approvals | P4 | ReviewQueue, PreviewModal, BulkReview | immutable revision approvals |
| /publishing | P2/P4 | Calendar, TargetMatrix, DeliveryStatus | scheduled/unknown/failed; reconcile |
| /ai/providers | P3 | ProviderForm, ModelRegistry, Quota | no secret response; cost policy |
| /ai/router | P3 | ModelPolicyEditor, ReasonLog | Free Only, Claude fallback |
| /workflows | P5 | Canvas, NodeInspector, ExecutionView | version + schema; mock ports |
| /autopilot | P5 | BufferPanel, StopDialog | stop blocks new sends |
| /analytics | P6 | MetricCharts, ViralList, RecommendationInbox | timestamp/source/cohort |
| /assets | P4/P7 | AssetGrid, RightsBadge, BrandKit | asset rights and retention |
| /timeline | P7 | Timeline, Undo, BatchPreview | revision + localization |
| /settings | P1/P8 | Roles, Billing, Workers, NextAI | permissions; simulated billing |
Không cần tạo đủ 42 màn hình trước P4. UI tham chiếu prototype là định hướng; không dùng fake numbers như dữ liệu thực.
