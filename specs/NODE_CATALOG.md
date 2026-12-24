# Workflow node registry đích
Mỗi node có key, type, version, config typed, input/output ports, skill version, cost policy, retry max, idempotency key, timeout và cancellation behavior. Schema tại schemas/workflow.schema.json kiểm tra hình dạng; engine kiểm tra DAG/port compatibility/references.
| Node | Input | Output | Khôi phục |
|---|---|---|---|
| trigger.schedule | timezone, local times | slot event | dedupe slot |
| trigger.manual | user request | context | run id |
| content.plan | campaign config | content ids | idempotency |
| ai.llm | typed prompt context | JSON result | budget reserve/retry |
| skill.execute | input, version | schema JSON | pin checksum |
| scene.split | script, durationMs | scenes | reject invalid sum |
| media.image/video | prompt, references | asset id | retry cảnh riêng |
| media.voice | narration, voice id | audio asset | consent/rights check |
| media.render | revision id, assets | artifact id | cache input hash |
| quality.check | artifact, policy | decision/evidence | fail closed nếu required |
| approval.wait | revision id | reviewer decision | durable waiting |
| publish.schedule | approved revision, slot | delivery ids | duplicate guard |
| publish.send | delivery id | external status | UNKNOWN reconcile |
| analytics.sync | platform, channel | snapshots | dedupe |
| logic.if | predicate | selected branch | deterministic |
| logic.merge | artifact ids | merged data | wait required inputs |
| workflow.call | pinned version,input | child run output | bounded recursion |
| storage.search | authorized query | asset ids | tenant filter |
| notification.send | approved target, message | receipt | idempotency |
MVP chạy tuyến cố định các node cần P4; UI graph/general executor P5. Node không nhận code người dùng tùy ý. Webhook kiểm tra auth, replay và URL allowlist/SSRF. Vòng lặp hữu hạn là node riêng; cạnh graph không được tạo cycle. 

## Hợp đồng cổng v3

[nodes.json](nodes.json) là danh mục 25 loại với cổng bắt buộc, tên kiểu, thời gian chờ tính bằng ms và số lần thử lại tối đa. Kiểu phải khớp tuyệt đối. [Workflow mẫu](fixtures/workflow.json) nối 13 bước, tách nhánh ảnh và giọng rồi hợp nhất. Dữ liệu truyền giữa node là ID trong workspace và phiên bản, không chuyển tệp nhị phân qua Redis.

| Nhóm | Cấu hình và quy tắc |
|---|---|
| trigger.manual, trigger.webhook | request gồm workspaceId, actorId, campaignId, requestId. Máy chủ xác minh actor. Webhook ghi eventId để chống phát lại |
| trigger.schedule, slot.resolve | Slot gồm campaignId, localDate, localTime, timezone, slotId. Chỉ chuyển sang Request nếu chưa bị dừng và slot còn thiếu |
| content.plan, ai.llm, skill.execute | Đánh số contentId, revisionId theo lô. ScriptBatch gồm script và durationMs. Cố định phiên bản model, Skill và costPolicy. Nạp cấu hình kênh từ DB |
| scene.split | Sắp theo ordinal. Mỗi cảnh có sceneId, prompt, narration, durationMs, tổng đúng durationMs của revision |
| media.image, media.video, media.voice | Ghép khóa revisionId + sceneId + inputHash. Cổng pictures nhận bộ hình hoặc clip để dựng. Thiếu quyền dùng hoặc tài nguyên thì chặn |
| logic.merge, media.render, storage.put | Đợi đủ track ảnh và giọng từng cảnh. Timeline chỉ tham chiếu assetId. RenderBatch ghi checksum, durationMs và kết quả ffprobe. Storage lưu object key theo workspace |
| quality.check, approval.wait | Chỉ chuyển cảnh đạt kiểm tra bắt buộc. ApprovedBatch chứa revisionId và approvalId. Timeout chặn, không tự thông qua |
| publish.schedule, publish.send, analytics.sync | Một Delivery mỗi đích, chỉ gửi bản đã duyệt. Receipt có deliveryId, externalId hoặc UNKNOWN. Bỏ qua bản chưa xác minh khi lấy MetricBatch |
| logic.if, logic.delay, logic.loop | Điều kiện khai báo, nhánh yes/no. Delay dùng thời điểm khôi phục. Loop bắt buộc maxIterations dương và trần chi phí, không nối ngược DAG |
| workflow.call, storage.search, notification.send | Gọi workflow con bằng version đã ghim. Tìm kiếm theo quyền. Thông báo dựa vào danh sách đích được cho phép, có khóa chống lặp |

Config v1 mở để bổ sung theo từng loại. Trình kiểm tra hiện kiểm cổng, DAG và chế độ mô phỏng của fixture, chưa thực thi node hay kiểm mọi quy tắc nghiệp vụ.
