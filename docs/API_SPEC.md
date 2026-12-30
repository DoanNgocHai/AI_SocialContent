> Cập nhật P1 ngày 24/12/2026. Xem [runtime đã kiểm tra](../docs/P1_LOCAL.md) và [giới hạn](../reports/P1.md). Các mô tả chưa có ứng dụng bên dưới thuộc thời điểm phát hành starter v3.

## 30/12/2026 · Khóa VieNeu cho Studio

POST speech nhận connectVieNeu kèm revision và key. Bỏ key để kiểm tra lại. removeVieNeu gỡ riêng khóa này. SpeechSettings.vieNeuBalance là số token khả dụng ở lần kiểm tra, vắng mặt nếu chưa lưu khóa. Số 0 vẫn là đã kết nối. Không trả lại key.

GET board/{item}/{version}/speech trả thêm vieNeuKey khi có khóa. Khi chọn VieNeu có khóa, POST cần route hiện hành và confirmVieNeuTokens đúng bằng true ngoài consent và runId. Owner/Admin xác nhận một lần cho từng lượt hoặc lô. Từ chối khi khóa hay lựa chọn đổi. Preview bằng GET sample không dùng token.

## 30/12/2026 · VieNeu V4 và ElevenLabs

Dưới /api/v1/workspaces/{workspaceId}/studio-ai, các thao tác danh mục, cấu hình và nghe mẫu yêu cầu Owner/Admin.

- GET speech/vieneu trả VieNeuCatalog, danh mục V4 công khai gồm id, tên, vùng, giới tính và mô tả. GET speech/vieneu/{voiceId}/sample chỉ nhận ID trong danh mục và trả BoardVoice từ bản thu mẫu đã có. Không đổi mặc định và không tổng hợp lời.
- POST speech với action select, revision, voiceId và model vieneu-v4 lưu lựa chọn vào SpeechSettings.vieNeu. Các trường saved, ready, model, voiceId, voices, remaining tiếp tục mô tả kết nối ElevenLabs. Chọn lại model ElevenLabs để chuyển mặc định. remove chỉ ngắt ElevenLabs. POST speech/preview là tổng hợp câu thử, có consent và runId. Giao diện VieNeu dùng GET sample.
- GET board/{item}/{version}/speech trả SpeechRoute gồm provider mặc định và revision sau khi kiểm tra quyền trên bản dựng. POST cùng đường dẫn nhận SpeechShot.route với nhà cung cấp đã xác nhận và revision. Server xác định lại từ bản skill đã lưu hoặc mặc định. VoiceId trong ProductionRules có tiền tố vieneu: cho VieNeu, ID cũ thuộc ElevenLabs. Từ chối 409 khi không khớp hoặc khi thiếu route cho VieNeu. Không tự gửi sang dịch vụ khác khi hết hạn mức.

## A01–A06 · Kịch bản có phản biện

Tại `/api/v1/workspaces/{workspaceId}/studio-ai/board/{item}/{version}/editorial`, GET trả trạng thái host và lượt gần nhất của người dùng ở bản phân cảnh hiện tại. Thêm `?runId=<uuid>` để xem một lượt. POST nhận [EditorialStart](../specs/fixtures/editorial-run.json) với consent=true, research=multi@1 và revision của BoardRevision đã lưu. Yêu cầu thiếu phiên bản tra cứu sẽ bị từ chối. Lượt cũ dùng phạm vi Wikipedia được tách riêng. ResearchLinks chứa tối đa ba cặp title và url. Chỉ chấp nhận liên kết Wikipedia tiếng Việt theo curid, DOI, Europe PMC theo MED và bài viết NASA Science. Dùng lại cùng nội dung, phiên đăng nhập và runId để tiếp tục khi PAUSED. POST `/{runId}/pause` dưới đường dẫn này yêu cầu dừng trước lượt tiếp theo. Tất cả trả EditorialStatus, không cache.

Khi SUCCEEDED, EditorialStatus có thể kèm [direction](../specs/fixtures/shot-plan.json) theo ShotPlan. Tối đa 24 dòng gốc đánh số từ 1, mỗi dòng có tối đa ba điểm cắt bổ sung. startsWith trỏ vào cụm từ đầu vế mới. Người dùng không phải nhập các trường này. Các mã nhân vật và khung được cấp trong Studio. Chỉ số phản biện, payoff và trích dẫn luôn trỏ vào dòng gốc. Web lưu Sequence với lời, thời lượng và ảnh tách riêng theo khung qua BoardSave hiện có.

Trạng thái [DRAFT](../specs/fixtures/editorial-draft.json) trả EditorialPreview trong draft, gồm output, direction tùy chọn và review. Chỉ SUCCEEDED trả output ở cấp cao nhất. Với DRAFT, sources là tài liệu tham khảo. BoardSave và BoardView giữ sequence.draftReview gồm reason và focus tùy chọn trích lời gốc. NO_SUPPORT là thiếu căn cứ, CONFLICT là mâu thuẫn, DEPENDENT là cùng gốc, CITATIONS là thiếu trích dẫn đúng dòng, UNCHANGED là không sửa, HOOK và SCRIPT là lỗi biên tập. INSUFFICIENT còn dùng khi không có nguồn và cho các lượt cũ. Không lưu toàn văn phản biện trong StudioRun.

Chỉ Owner của workspace đã bật host có thể khởi chạy. Kiểm tra phiên, item, phiên bản và quyền khi nhận lệnh, trước và sau mỗi bước. Không có quyền trả 403, không thấy đối tượng trả 404, sai phiên bản, host ngoại tuyến hoặc đổi yêu cầu trả 409. Một bản phân cảnh chỉ nhận một lượt mới trong 24 giờ. Khóa Redis và kết quả tạm hết hạn sau 24 giờ. Khi hết hạn cần xác nhận lượt mới trên bản mới. Kịch bản đã lưu cùng liên kết nguồn thuộc BoardRevision.

## 29/12/2026 · Thùng rác Studio

POST planner nhận trashProject hoặc restoreProject với itemId, version và studioRevision, xem [fixture](../specs/fixtures/studio-trash.json). Owner, Admin, Manager và Creator trong phạm vi kênh. Trạng thái hoặc phiên bản cũ trả 409. PlannerView.items vẫn trả bài kèm studioDeletedAt và studioRevision. Studio ẩn dự án khỏi danh sách chính, bộ chọn và liên kết trực tiếp cho tới khi khôi phục. Lịch đăng vẫn có hiệu lực.

## 29/12/2026 · Thử thủ công từng model

POST /api/v1/workspaces/{workspaceId}/studio-ai/providers/probe nhận ModelProbe, trả ProbeResult. Owner/Admin, consent=true, revision hiện hành và runId mới mỗi lần xác nhận. Cùng runId trong cửa sổ 15 phút trả kết quả cũ hoặc BUSY. Chỉ gửi câu cố định Reply with only OK. Trường http là trạng thái nhà cung cấp nếu nhận được. OK yêu cầu văn bản không rỗng. Không trả nội dung thô.

## 29/12/2026 · Phân cảnh và giọng đọc

POST studio-ai nhận creative với mode topic, text chứa JSON TopicBrief. TopicOutput có 4–24 khung, ít nhất hai cảnh và ít nhất một cặp khung cùng cảnh liên tiếp. POST speech/preview nhận SpeechPreview với selection tùy chọn để thử trước khi lưu. Cả preview và tạo giọng cho khung đều có thể trả 402. Không đổi DB.

## 29/12/2026 · Quy tắc sản xuất theo mẫu

VideoSkill và storyboard.skills nhận production tùy chọn theo ProductionRules. SpeechShot.skill nhận skillId và revision, tra cứu giọng theo workspace trên máy chủ. Mẫu thiếu hoặc giọng không còn trong danh sách đã kết nối trả 409. Không đưa voiceId vào dữ liệu gửi AI viết kịch bản và chia cảnh.

## 29/12/2026 · Thư viện Video Skills

GET và POST /api/v1/workspaces/{workspaceId}/studio-ai/video-skills trả VideoSkillLibrary. Owner và Admin dùng save với UUID và số phiên bản kế tiếp, hoặc pin với channelId, previous và target (null để bỏ ghim). Gửi lại đúng bản mới nhất không tạo thêm bản. Sai phiên bản trả 409, kênh hoặc bản ghim ngoài workspace trả 404, sai quyền trả 403. Manager và Creator đọc thư viện chung và chỉ thấy kênh được cấp. Board lưu bản sao chỉ dẫn và skills.source tùy chọn để phân biệt các bản trùng nội dung.

## 29/12/2026 · S15 · Nhân vật và bối cảnh theo shot

SeriesProfile.characters tùy chọn chứa tối đa 3 thẻ có id UUID duy nhất, name, appearance và wardrobe. Trên shot, bỏ characters để tự động, dùng [] cho cảnh không người hoặc danh sách UUID thuộc series hiện tại để chọn cụ thể. API từ chối tham chiếu lặp hoặc ngoài hồ sơ. location tùy chọn tối đa 200 ký tự. Dữ liệu nằm trong JSON của revision, hồ sơ cũ vẫn hợp lệ.

## 29/12/2026 · S14 · Cài đặt AI và ElevenLabs

Dưới /api/v1/workspaces/{workspaceId}/studio-ai, GET speech trả SpeechSettings, POST speech nhận SpeechAction connect, select hoặc remove kèm revision. POST speech/preview nhận SpeechRun trả BoardVoice với câu cố định. Ba thao tác này dành cho Owner/Admin. POST board/{item}/{version}/speech dùng quyền sửa board, nhận SpeechShot gồm text tối đa 600 ký tự, runId UUID và consent true, trả BoardVoiceRef. Khi từ chối gói dùng 403, cấu hình cũ hoặc bận 409, dữ liệu không hợp lệ 422, vượt hạn mức 429.

## 29/12/2026 · S11–S12 · Clip và xuất MP4 dọc

Trong /api/v1/workspaces/{workspaceId}/studio-ai/board/{item}/{version}, POST clip nhận video/mp4 H.264 3–10 giây tối đa 15 MiB và trả digest. GET clip/{digest} trả MP4 10 giây đã chuẩn hóa. Lưu sequence.shots[].image.clipDigest, xuất manifest có clipDigest ở shot. POST render/{revision} nhận {"confirm":true} sau khi duyệt ảnh và lưu. GET cùng URL trả state idle, pending, ready hoặc failed và progress 0–100. GET render/{revision}/file tải MP4. Kiểm tra quyền kênh, phiên làm việc và bản mới nhất. 409 khi cũ, 404 nếu thiếu tài nguyên, 400 nếu vượt 600000 ms. Job trùng phiên và revision dùng cùng ID, bản xuất dùng chung theo item, version và revision.

## 29/12/2026 · S10 · Bản thu theo shot

POST và GET dưới /api/v1/workspaces/{workspaceId}/studio-ai/board/{item}/{version}/voice. POST nhận {data} là PCM mono 16 kHz signed 16-bit little endian mã hóa base64, 16.000–3.840.000 byte chẵn trước mã hóa. Trả digest SHA-256 và durationMs làm tròn lên. GET /voice/{digest} trả {data}. Khi lưu và xuất manifest, API đối chiếu voiceDigest và durationMs trong cùng workspace và item.

## 29/12/2026 · S09 · Dữ liệu cảnh đã duyệt

GET /api/v1/workspaces/{workspaceId}/studio-ai/board/{item}/{version}/manifest/{revision} dùng quyền đọc bảng phân cảnh, đọc DB ở mức RepeatableRead và trả SequenceManifest v1. API kiểm tra phiên bản bài, revision mới nhất, toàn bộ lời kể, xác nhận duyệt và quyền sở hữu ảnh theo bài. Trả 409 khi sai revision hoặc thiếu điều kiện, 404 nếu không tìm thấy ảnh hoặc bài. Xem specs/fixtures/sequence-manifest.json. Duyệt ảnh khác với phê duyệt nội dung để đăng.

## 29/12/2026 · S07–S08 · Tạo và duyệt ảnh phân cảnh

BoardSave và BoardView nhận sequence.shots[].image tùy chọn gồm digest, prior tùy chọn và approved. Cả hai mã ảnh phải thuộc đúng workspace và bài, dùng lại API board/image và kiểm soát revision. Không đưa mã ảnh vào previous gửi AI. Không thay đổi DB.

## 29/12/2026 · S04–S06 · Hồ sơ series và prompt ảnh

GET /api/v1/workspaces/{workspaceId}/studio-ai/board/{item}/{version}/series dùng quyền đọc bảng của tập hiện tại. Lấy tối đa 50 hồ sơ gần nhất trong cùng workspace và kênh, chọn bản mới nhất theo tên đã bỏ khoảng trắng hai đầu và chuyển chữ thường. BoardSave nhận sequence.series tùy chọn gồm name, cast, setting, look. Hồ sơ nằm trong lịch sử BoardRevision, không thêm migration.

## 29/12/2026 · S01–S03 · Phân cảnh linh hoạt

BoardSave nhận thêm trường sequence tùy chọn gồm source (tối đa 50.000 ký tự), pace và shots (tối đa 500 phần tử có UUID riêng). Lời kể đã chia phải khớp toàn văn hoặc phần đầu theo thứ tự từ sau chuẩn hóa khoảng trắng. Dữ liệu lưu bằng JSON trong BoardRevision, giữ kiểm tra phiên bản và tương thích bản cũ. Xem specs/fixtures/storyboard-sequence.json.

## 29/12/2026 · G03–G06 · Google Flow local

Dịch vụ tùy chọn ngoài NestJS. POST `https://localhost:44410/api/v1/flow-local` từ https://localhost:44409, JSON với X-NextSocial bằng 1. Gửi `{"check":true}` nhận gflow-1, chỉ báo tiến trình sẵn sàng. Tạo cảnh cần cookie phiên, plan dạng workspaces/{workspaceId}/studio-ai/plan/{item}/{version}, id UUID mới, slot 0–5, kind image hoặc video, prompt, limit và image JPEG base64 riêng cho video. Trả byte PNG hoặc MP4 tối đa 15 MiB. 403 khi thiếu quyền, 409 khi bận hoặc trùng, 422 PRICE khi giá không phù hợp.

## 28/12 · Rút gọn Studio và đối chiếu nội dung

CreativeOutput mode story thêm coverage gồm 1–12 phần tử với point, scene (số cảnh từ 1, 0 khi thiếu) và quote. BoardSave hỗ trợ mustCover và coverage tùy chọn. Khi ghi vào bảng, liên kết dùng id ổn định của cảnh thay vì thứ tự. Mở được nháp trước thay đổi. Xem specs/fixtures/creative-story.json và specs/fixtures/storyboard.json.

## 28/12 · Prompt Video Studio v2

Trong StudioCommand creative, text tối đa 7200 ký tự. Kết quả ideas trả 5 hướng, recommended đánh số từ 0 và rationale. Story trả continuity, publication và 3–12 cảnh. Shot chỉ trả camera, visual, motion, transition và sound của một cảnh. Dữ liệu gốc từ nhà cung cấp có ví dụ ở `specs/fixtures/creative-story.json`. Các trường bổ sung trong bản lưu là tùy chọn để đọc dữ liệu cũ. FlowDirection cho phép chỉ số góc 8 để lấy chỉ dẫn trực tiếp từ phân cảnh.

## 28/12 · Studio và Playground chỉ dùng API

Studio dùng STUDIO_API_ENABLED trong compose.ai.yaml. Gateway yêu cầu model API nằm trong danh sách cho phép, FREE_ONLY, hạn mức và xác nhận trước khi gửi. Không có đường gọi suy luận local. Các dịch vụ cũ thuộc profile legacy-local, đã dừng. Giữ file model và lịch sử để tránh mất dữ liệu. Các mục mô tả chạy Qwen, LCM hoặc Piper bên dưới chỉ còn giá trị lịch sử.

Ưu tiên Gemini 3.5 Flash Lite khi chưa chọn API. Giữ các lựa chọn API đã lưu. Nếu khóa hết thời hạn kiểm tra 24 giờ, vào Nhà cung cấp AI để kiểm tra lại. Khi thiếu API ảnh, dùng Google Flow hoặc tải ảnh. Giọng đọc dùng tệp. Kiểm tra chất lượng phân cảnh bằng mẫu Mandela trên API đã chọn, không so sánh model local.

Các ID local vẫn đọc được trong dữ liệu cũ. Lệnh thiếu model hoặc chọn model ngoài danh sách trả NEEDS_CONFIGURATION. Lưu mặc định workspace bằng ID local trả 409. Giá trị manual cho phép lưu nháp khi chưa có model.

# Hợp đồng API dự thảo

## Chỉ dẫn hình ảnh theo bài

PlanView.plan.flow là cấu hình tùy chọn cho kế hoạch Studio cũ và mới. style chọn một trong tám chế độ. continuity tối đa 260 ký tự, shots gồm 6 chỉ số góc máy từ 0 đến 7, details gồm 6 chuỗi tối đa 500 ký tự mỗi cảnh. Prompt ảnh Flow được ghép ở web, không thay giới hạn mô tả 135 ký tự của model local. Không thêm endpoint gửi dữ liệu Google.

## AI Playground

StudioCatalog.quotas trả danh sách tùy chọn theo model Gemini. rpm, tpm, rpd là trần cấu hình. recent là lượt 60 giây qua, reserved là token đầu vào dự trù, used là lượt trong ngày theo giờ Thái Bình Dương. paused báo tạm ngưng sau 429. Các con số này chỉ phản ánh NextSocial. Máy chủ trả WAITING_QUOTA khi vượt trần.

`POST /api/v1/workspaces/{workspaceId}/studio-ai/playground` yêu cầu Owner/Admin, phiên và X-NextSocial. Xem PlaygroundCommand, PlaygroundResponse trong OpenAPI. Mỗi runId dùng cho một model và nội dung, dùng chung quota với Studio. Giới hạn 135 ký tự tạo ảnh, 500 cho script, 1200 cho caption, visual và motion. Trả output, ms, tokens nếu có và cost bằng 0 trong FREE_ONLY. Model đã tắt trả NEEDS_CONFIGURATION. Cloud yêu cầu consent và tuyến miễn phí đã xác minh. Cấu hình /studio-ai/models hỗ trợ disabled, giữ danh sách cũ nếu không gửi trường này. Phiên bản cũ hoặc tắt mặc định trả 409.

Gốc /api/v1/workspaces/{workspaceId}. Xác thực người dùng, xác minh membership và quyền trên tài nguyên. Lệnh tạo nhận Idempotency-Key. Nếu cùng khóa và payload, trả lại kết quả cũ. Payload khác trả 409. Lệnh nền trả 202 kèm runId. Phân trang bằng cursor.

| Phương thức và đường dẫn | Dữ liệu / kết quả |
|---|---|
| GET /channels | items gồm platform, status, capabilities, nextCursor |
| POST /campaigns | Tạo cấu hình, trả 201 và campaignId |
| POST /campaigns/{id}/plan | Tạo slot, trả runId |
| GET /runs/{id} | state, progress, errors, updatedAt |
| PATCH /revisions/{id}/scenes/{sceneId} | text, prompt, durationMs, If-Match, trả revisionId mới |
| POST /revisions/{id}/render | Dựng từ phiên bản bất biến |
| POST /revisions/{id}/approval | decision, reason, expectedVersion |
| POST /revisions/{id}/deliveries | targets gồm channelId, slotId, scheduledAt. Trả trạng thái từng đích |
| POST /deliveries/{id}/reconcile | Đối soát kết quả chưa rõ trước khi thử lại |
| GET /analytics | channelId, from, to, metrics và nguồn |

Ví dụ thân yêu cầu tạo chiến dịch với ID minh họa

```json
{"topic":"Nấu ăn gia đình","startDate":"2027-01-01","timezone":"Asia/Ho_Chi_Minh","localTimes":["18:30"],"days":30,"durationMs":60000,"channelIds":["fb1","tt1","yt1"],"strategy":"shared","costPolicy":"FREE_ONLY","mode":"simulation"}
```

Kết quả kỳ vọng sau khi tạo kế hoạch là 30 content và 90 đích dự kiến. Chưa có lệnh đăng thật. Lỗi trả code, message, requestId và retryable. Dùng 403 khi thiếu quyền, 409 khi phiên bản cũ hoặc trùng lịch, 422 khi dữ liệu sai, 429 khi hết quota. Không ghi secret vào thông báo.

V2: xem OpenAPI draft tại [specs/openapi.json](../specs/openapi.json) và fixture [campaign](../specs/fixtures/campaign.json). Dev2 bổ sung endpoint thiếu theo Phase, Dev1 review DTO + mock. Tất cả đường dẫn trong bảng là tương đối với workspace; health/session/workspaces là ngoại lệ global.

## Bổ sung v3

Nguồn hợp đồng dự thảo là specs/openapi.json. Đăng nhập tạo session cookie và trả metadata, không trả mật khẩu. Đăng xuất thu hồi digest. Bảo vệ request thay đổi trạng thái bằng kiểm tra nguồn và CSRF. OAuth start lưu state một lần, ràng buộc actor, provider, workspace, thời hạn và đường về nội bộ. Callback kiểm tra session và state, đổi code phía máy chủ, chỉ trả receipt. Không ghi query chứa code vào log.

Upload hai bước. Server xác định quyền và kích thước trước khi cấp ticket ngắn hạn. Complete kiểm tra tệp và quyền sử dụng trước khi sẵn sàng. Không nhận đường dẫn hệ thống tệp của người dùng. Router preview chỉ trả ứng viên và lý do, không gọi model. Giá trị tiền dạng chuỗi thập phân theo đơn vị nhỏ nhất. Khóa các hàng ngân sách từ workspace tới phạm vi con theo thứ tự cố định trong cùng giao dịch. Không tự quy đổi tiền tệ khi thiếu tỷ giá.

OpenAPI là thiết kế, chưa có server. Cần khóa schema chi tiết cho editor nâng cao, analytics thử nghiệm, marketplace và thanh toán thật ở phase tương ứng. Không dùng hợp đồng preview billing làm lệnh thu tiền.


## Facebook Page · 25/12/2026

Callback Facebook chuyển hướng về operations với facebook=select khi có Page hợp lệ, no_pages nếu danh sách rỗng, missing_task nếu không có quyền CREATE_CONTENT hoặc PROFILE_PLUS_CREATE_CONTENT, incomplete nếu thiếu dữ liệu cần thiết. Giao diện vẫn đọc được empty của phiên cũ. Không đưa token vào URL chuyển hướng.


## Studio AI · 28/12/2026

`POST /api/v1/workspaces/{workspaceId}/studio-ai` dùng session, Origin và X-NextSocial như planner. Xem [request mẫu](../specs/fixtures/studio-ai.json) và [OpenAPI](../specs/openapi.json). Owner, Admin, Manager và Creator có quyền kênh nguồn. Máy chủ kiểm tra phiên bản hiện tại và quyền trước và sau suy luận. Không nhận API key hoặc URL trong lệnh tạo. Chỉ nhận model đúng với loại tác vụ trong StudioCommand. Model cloud yêu cầu consent=true và quyền sử dụng theo [chính sách](AI_GATEWAY.md).
- GET và POST `/api/v1/workspaces/{workspaceId}/studio-ai/providers` chỉ Owner/Admin. ProviderAction nhận provider, revision, action save/check/remove. Chỉ save nhận key. Trả ProviderView không có khóa. Xung đột 409, lỗi kiểm tra 422, thiếu khóa máy chủ 503.
- GET và POST `/api/v1/workspaces/{workspaceId}/studio-ai/plan/{item}/{version}` kiểm quyền ghi và phiên bản hiện tại. POST nhận [PlanView](../specs/fixtures/studio-plan.json), revision độc lập với phiên bản video. Gửi plan null để xóa cấu hình riêng. Không đổi duyệt video.

- GET `/api/v1/workspaces/{workspaceId}/studio-ai/models` đọc StudioCatalog gồm enabled, small, canEdit, version và defaults. Thành viên workspace mới được đọc. POST cùng URL nhận StudioSettings gồm version và defaults. Chỉ Owner/Admin được lưu, xung đột phiên bản trả 409. Bản đang mở giữ lựa chọn hiện tại.
- Studio gửi model tường minh sau khi áp dụng lựa chọn cảnh, bài, workspace. Với client cũ bỏ model cho script, image, voice, API lần lượt giữ qwen3-1.7b, LCM DreamShaper v7 và Piper vais1000. manual là lựa chọn giao diện, không gọi model.
- Tác vụ caption, visual, [motion](../specs/fixtures/studio-motion.json) bắt buộc model qwen3-1.7b hoặc qwen3-0.6b và text 1–1200 ký tự. Kết quả trả task, model, text. visual tối đa 135 ký tự, caption và motion tối đa 600. STUDIO_SMALL cần bật để chạy 0.6B. Không chuyển model khi lỗi.

- `StudioCommand` có itemId, version, runId UUID, task và text. script nhận chủ đề 3–500 ký tự. image nhận mô tả 3–135 ký tự. voice nhận lời 1–112 ký tự.
- HTTP 200 trả `StudioResult` có script với caption và 6 cặp subtitle/prompt hoặc data base64 JPEG/WAV. Nhánh task=error gồm NEEDS_CONFIGURATION, WAITING_QUOTA, BUSY, INVALID_OUTPUT, UNAVAILABLE. Lỗi quyền, phiên bản và dữ liệu dùng HTTP 401/403/404/409/422.
- Gửi lại cùng runId và nội dung trong 15 phút dùng lại kết quả theo workspace và membership. Trùng ID nhưng khác payload trả 409. Nút thử mới tạo runId mới. Log giới hạn ở mã lượt, loại, model, thời gian, trạng thái, số token nếu có, chi phí API và phiên bản adapter.
- Không tạo revision tại endpoint AI. Lệnh planner story nhận thêm caption tùy chọn. Khi bỏ qua trường này giữ nguyên caption hiện tại. Xem [Studio local](AI_GATEWAY.md).

## A04 · 25/12/2026

- `POST /api/v1/workspaces/{workspaceId}/planner` nhận thêm `action="story"`, `itemId`, `version`, `rights=true`, `scenes` theo [OpenAPI](../specs/openapi.json). Quyền ghi gồm Owner, Admin, Manager và Creator có quyền trên kênh. Lưu khác dữ liệu hiện tại tạo revision chưa duyệt, giữ caption. Gửi lại cùng dữ liệu ở phiên bản hiện hành không tạo thêm revision. Phiên bản cũ trả 409.
- Mỗi cảnh có `imageSource`, `voiceSource`, `subtitle`, `image` và `voice`. Ảnh JPEG baseline 720 × 1280 tối đa 240.000 byte, PCM mono s16le 16 kHz dài 3.200–320.000 byte chẵn, cả hai gửi base64. Dữ liệu không đạt kiểm tra trả 422. Giới hạn JSON toàn yêu cầu 5 MiB.
- `GET /api/v1/workspaces/{workspaceId}/planner/story/{itemId}/{version}` trả `FilmView` cho người có quyền xem kênh nguồn. Dùng `private, no-store`. Thiếu phiên trả 401, ngoài workspace trả 403, không thấy bản hiện hành trong phạm vi kênh trả 404. Planner chỉ trả cờ `film` trên item và slot.
- `POST /api/v1/workspaces/{workspaceId}/planner/story/{itemId}/{version}/motion/{slot}` với cookie, Origin, X-NextSocial, Content-Length và body nhị phân video/mp4. Slot 0–5. Quyền ghi như story. Giới hạn 15 MiB, H.264 3–10 giây, tối đa 8,5 triệu pixel, cạnh tối thiểu 64 px, tỉ lệ từ 1:4 đến 4:1. Trả 200 với motionHash. Quá cỡ 413, sai định dạng 422, bộ mã hóa bận 503.
- Redis giữ một clip chuẩn hóa mỗi slot trong 900 giây theo phiên, workspace, bài, phiên bản và slot. POST story gửi motionHash trong cảnh cùng xác nhận quyền. Chấp nhận hash đã tải hoặc của chính slot ở bản hiện hành. Bỏ hash để quay về ảnh. GET FilmView trả thêm motion base64 với motionHash cho từng cảnh có clip. Khi lưu bỏ trường motion để giữ giới hạn JSON.
- Xuất video tiếp tục dùng `video-exports`. `VideoStatus.failedScenes` tùy chọn chứa số thứ tự 1–6 khi dựng cảnh lỗi. Xem [quy trình và giới hạn](VIDEO_ENGINE.md).

## A01–A03 · 25/12/2026

POST /api/v1/workspaces/{workspaceId}/channel-links dùng LinkAction và LinkResult. Xem [hợp đồng và quyền](engineering/CHANNEL_LINKS.md).

## Chẩn đoán TikTok · 25/12/2026

Sau callback TikTok, operations?tiktok= nhận thêm callback_error, local_error hoặc oauth_ với hậu tố client, grant, request, network, token, profile, profile_auth, scope, limit, identity. Không trả nội dung lỗi thô của nhà cung cấp.

## Bảng phân cảnh Studio

Trong `/api/v1/workspaces/{workspaceId}/studio-ai`, `GET board/{item}/{version}` trả bản mới nhất hoặc revision 0 và board null. Thêm `?revision=N` để đọc lịch sử. `POST` cùng URL nhận BoardSave và thêm bản kế tiếp. Phiên bản bài hoặc revision cũ trả 409. `POST .../image` nhận BoardImage base64 JPEG, PNG hoặc WebP tối đa 3 MiB, trả digest SHA-256. `GET .../image/{digest}` đọc theo bài. Tất cả yêu cầu quyền sửa kênh, POST yêu cầu chống CSRF. File tải lên tồn tại ngay cả khi chưa lưu nháp. Lịch sử và ảnh theo bài bị xóa theo khóa ngoại khi xóa bài. Khóa và duyệt là trạng thái biên tập ở UI. POST studio-ai hỗ trợ creative với mode ideas, story hoặc shot qua cùng kiểm quyền, consent và hạn mức. Ví dụ `specs/fixtures/storyboard.json`.
