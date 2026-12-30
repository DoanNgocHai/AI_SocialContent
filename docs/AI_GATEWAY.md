# Định tuyến và hạn mức

## 30/12/2026 · Kết nối CLI trên Studio Tép local

Với Docker ns-tep-test đang chạy, dùng PowerShell tại thư mục dự án và chạy `./scripts/start-tep-cli.ps1`. Tệp `.local/tep-test/editorial.workspace` chứa một ID workspace lấy từ URL Studio. Dùng Node 24 trong .local/tep-tools, cấu hình .local/tep-test/.env và Redis ns-tep-test. Cần build contracts và database trước, có Codex trong PATH hoặc VS Code, Antigravity CLI trong PATH hoặc thư mục mặc định trên Windows. Có thể thêm `-AccountsOnly` để chỉ chạy dịch vụ tài khoản. Sau khi khởi động lại máy, chạy lại script.

Mở http://127.0.0.1:33006/workspaces/<workspaceId>/ai?tab=cli bằng tài khoản OWNER và chọn Kiểm tra lại. Dịch vụ trên 127.0.0.1:44412 chỉ nhận Origin của Studio 33006, đúng Host, workspace, phiên và quyền OWNER kiểm tra qua API 44006. Chế độ HTTPS 44409/44411 của stack cũ giữ riêng. Nếu cài thêm CLI sau khi mở dịch vụ, khởi động lại dịch vụ tài khoản để nhận đường dẫn mới.

Từ chủ đề → Viết kịch bản và chia cảnh → xác nhận dùng Codex viết, Antigravity phản biện. Nếu một bên chưa đăng nhập hoặc hết hạn mức, dừng và kiểm tra tài khoản. Không tự chuyển sang API trả phí. Gemini CLI và Claude Code không tham gia tuyến này. Tạo ảnh nhân vật vẫn cần model ảnh riêng.

## 30/12/2026 · TEP-08 · Thiết kế nhân vật 2D

Trước khi tạo dự án, Owner/Admin dùng studio-ai/playground. Trong dự án dùng studio-ai theo quyền trên item. Mỗi lần tạo cần xác nhận prompt, chỉ gửi mô tả kèm chỉ dẫn 2D, không gửi chân dung hay chủ đề. Dùng studioModel cho image và FREE_ONLY, không tự thử lại. Khi thiếu model, vẫn dùng được ảnh tải lên hoặc mô tả.

## 30/12/2026 · Codex Team và tiếp tục kịch bản

Web/API team-af7d1731 và hai tiến trình CLI local đã cập nhật. Team dùng cùng điều kiện với Free/Plus/Pro, hasCredits phải là false và cả hai khung dùng dưới 95%. Antigravity còn ít nhất 10% tuần. EditorialStatus.reason có mã CODEX_* và AGY_* trong OpenAPI, vẫn đọc LIMIT cũ. Dùng Tiếp tục với cùng runId và nội dung đã lưu trong 24 giờ.

Đã kiểm tra trực tiếp quota both, không gửi prompt. 19 test, editorial-db và editorial-browser --directed trên DB riêng với AI giả lập đạt, gồm hết hạn mức giữa các bước, tải lại và giữ lượt viết. Kịch bản local còn PAUSED trước tìm nguồn, chưa thực thi AI thật.

## 30/12/2026 · Tài khoản CLI local

Cài đặt AI → Tài khoản CLI (?tab=cli). scripts/start-local-https.ps1 gọi scripts/start-cli.ps1 cho workspace editorial. Dịch vụ HTTPS 127.0.0.1:44411 kiểm tra Origin, phiên và OWNER. Đọc Codex, agy, Claude Code. Chỉ mở lệnh đăng nhập cố định khi xác nhận, không tự đăng xuất. Codex Team đã được hỗ trợ theo cập nhật bên trên. Claude xem /usage khi đăng nhập.

Web cli-5f60990a local. 19 test cli-accounts và editorial-pipeline đạt, ai-browser.mjs --cli-settings dùng mock, HTTPS thiếu phiên trả 403. Đã đọc quota thật qua snapshot(), chưa đổi tài khoản hay xác nhận OAuth thật qua web.

## 30/12/2026 · S14 · Kết nối khóa VieNeu

Theo phê duyệt của chủ dự án, chỉ tuyến đọc lời trong Studio có xác nhận riêng mới được dùng token khóa VieNeu. Khóa lưu mã hóa trong cấu hình giọng, tách khỏi khóa ElevenLabs. Xác minh bằng GET /api/v1/balance và dùng POST /api/v1/audio/speech với Bearer, không chuyển hướng. VieNeu có thể tính vào gói trả phí khác trên cùng tài khoản. Khi lỗi dừng lô, không tự chuyển tuyến. Không đổi chính sách mặc định cho các dịch vụ khác. Xem [tài liệu VieNeu](https://docs.vieneu.io/docs/cloud-api/overview).

## 30/12/2026 · S14 · Giọng đọc VieNeu V4

Capability TTS tiếng Việt. Khi chưa lưu khóa, chỉ dùng [API miễn phí VieNeu](https://docs.vieneu.io/vi/docs/cloud-api/free-no-account), không gửi khóa hoặc tự chuyển sang tuyến có phí. Danh mục V4 lấy từ api.vieneu.io/api/v1/voices?engine=v4 và lưu tạm 15 phút. Mẫu có sẵn lấy từ trang giọng công khai trên www.vieneu.io theo ID cho phép. Nếu cấu trúc trang đổi, giao diện có liên kết mở trang giọng. Nghe mẫu không sử dụng lượt tạo lời.

Studio xác nhận nhà cung cấp trước khi gửi lời. Kiểm tra GET /api/v1/free trước từng lượt, kết hợp với hạn mức Redis của workspace. Chỉ POST /api/v1/free/audio/speech nếu xác minh được hạn mức. Quỹ dùng chung có thể trả 429 dù hạn mức mạng còn. Không gửi lại tự động. FFmpeg chuẩn hóa WAV và bản nghe MP3 thành PCM mono 16 kHz, giới hạn 120 giây. Thiết lập dùng chung bản ghi cấu hình giọng đã mã hóa, không thay khóa khi đổi mặc định.

## 30/12/2026 · Studio A01–A06

[Tuyến local có phản biện](project/EDITORIAL_WORKFLOW.md) dùng quyền Owner và xác nhận riêng khi bắt đầu hoặc tiếp tục sau tạm dừng. Sau khi xác nhận multi@1, A03 tìm trên Wikipedia tiếng Việt và Crossref, bổ sung Europe PMC hoặc NASA Science theo chủ đề. Một nguồn cho phép Codex viết nháp. Khi đủ hai nguồn độc lập, Antigravity phản biện. Bản chưa đủ căn cứ chỉ nhận DRAFT. Mỗi CLI có thời gian chờ tối đa 180 giây. Không tự chuyển sang API khi thiếu hạn mức. Giữ các tuyến API và quyền thử GPT thủ công tách riêng.

## P2.1 · Studio topic

Xem [quy trình một lượt](project/EDITORIAL_WORKFLOW.md). StudioRun.route ghi workflow studio-topic@1 và whatIf khi chuẩn bị gửi. Nếu hợp lệ, bổ sung angle, payoff và frames. Không lưu phiếu thảo hay văn bản mới trong bảng lịch sử. Dữ liệu truyền cho nhà cung cấp nằm trong đề bài đã xác nhận. Giữ chính sách kiểm quyền, FREE_ONLY, giới hạn và chống gửi trùng. Chuẩn phản hồi nội bộ của model đã đổi, cần triển khai web và API cùng phiên bản.

## P1.1 · Lịch sử Studio

Sau kiểm quyền, cấu hình, đồng ý, giữ hạn mức và xác nhận quyền lần hai, API ghi StudioRun trước fetch cho tác vụ văn bản và ảnh của dự án. Không ghi khi từ chối trước khi gửi, chạy Playground, thử model, Flow CLI hoặc ElevenLabs. Với creative, skillRef tùy chọn phải khớp workspace, revision, chỉ dẫn công đoạn và packId đã lưu nếu có. Topic đối chiếu cả direction. PackId không có skillRef chỉ là thông tin do client khai báo. API tự tính route cho topic có mã mẫu. Dữ liệu cũ thiếu mã giữ cách xử lý cũ.

Dấu vân tay HMAC-SHA256 dùng khóa session với tiền tố studio-request-v1, workspace, model và body gửi đi, không có header. Đổi khóa làm thay đổi dấu vân tay. Không thể dựng lại prompt từ dấu này. Bảng không lưu raw input/output. Redis vẫn giữ phản hồi tạm cho cơ chế gửi lại cũ. Bản thảo lưu riêng.

Cùng workspace, thành viên và runId chỉ ghi một lần. Cache còn hiệu lực trả kết quả hoặc BUSY, thay lệnh hay mất cache trả 409. Nếu tiến trình dừng giữa lúc ghi STARTED và cập nhật kết quả, chưa thể xác nhận nhà cung cấp đã nhận hay chưa. Không gửi lại tự động. Không có API đọc lịch sử công khai.


## 29/12/2026 · Kiến thức theo chủ đề

Ở mode topic, topicResponseSchema và parseTopicResponse dùng cùng chỉ dẫn knowledgeStory để nhận bốn mảng observe, explain, apply, answer. Sau kiểm tra, API gắn tên chương tiếng Việt và trả TopicOutput như trước. Các bộ khác vẫn nhận shots. Không tăng số lượt gọi hoặc thay đổi FREE_ONLY.

## 29/12/2026 · Thử thủ công từng model

Cài đặt AI → Thử model. Mặc định chỉ thử các model văn bản FREE_ONLY. Riêng OpenAI có thể cấu hình STUDIO_OPENAI_MANUAL_PROBE=workspaceId:revision trên API để bật thử thủ công với OPENAI_PAID_ONCE. Phải xác nhận từng lần, không tự thử lại, không mở tuyến sản xuất. Dùng Chat Completions với store=false và max_completion_tokens=128. Giới hạn token không đảm bảo chi phí bằng 0. Thay khóa làm mất quyền thử có phí. Gỡ biến và nạp lại API để vô hiệu hóa.

## 29/12/2026 · Phân cảnh và giọng đọc

Kiểm tra kết nối đọc gói và danh sách giọng. Quyền tổng hợp phụ thuộc từng giọng. Giọng Có sẵn được ưu tiên trong danh sách. HTTP 402 báo yêu cầu trả phí. Nghe thử lựa chọn chưa lưu chỉ dành cho quản trị, vẫn kiểm tra phiên bản, hạn mức Free và đồng ý từng lần.

## Bộ skill video theo ngữ cảnh · 29/12/2026

Trong mode sequence, web và API dùng sequenceSystem(instruction) để hiển thị và gửi cùng quy tắc chia lời kể kèm chỉ dẫn hình của bộ skill. Các quy tắc bảo toàn lời kể, schema và xác nhận gửi vẫn áp dụng. Xem [bộ skill](SKILL_ENGINE.md).

## 29/12/2026 · S15 · Nhân vật và bối cảnh theo shot

Studio tìm tên đầy đủ trong mô tả hình, dùng lời kể nếu chưa có mô tả. Nếu thiếu tên khớp, prompt kèm các thẻ để tham khảo khi nhân vật xuất hiện. Khi chọn thủ công, chỉ gửi thẻ đã chọn thay cho mô tả nhân vật chung. Bối cảnh riêng thay thế địa điểm series. Phong cách chung vẫn được giữ. Flow giới hạn 1.600 ký tự, cần rút gọn khi vượt. Đây là hướng dẫn bằng văn bản, chưa khóa khuôn mặt bằng ảnh tham chiếu.

## 29/12/2026 · S14 · Cài đặt AI và ElevenLabs

Mở /workspaces/{workspaceId}/ai?tab=speech bằng Owner hoặc Admin. Dán khóa ElevenLabs, kết nối, chọn giọng, lưu rồi nghe thử. Trong phân cảnh linh hoạt dùng Tạo giọng AI từng shot hoặc tạo cho các shot còn thiếu. Xác nhận trước khi gửi lời đọc, giữ tab mở. Mỗi kết quả cập nhật thời lượng và lưu một revision. Không tự đăng.

Cài đặt AI tách kết nối API, model theo tác vụ, giọng và hạn mức. Playground dùng thử. Khóa và lựa chọn giọng nằm trong StudioProvider riêng mã hóa theo workspace, không trả khóa cho trình duyệt. Quyền cần cho khóa gồm đọc thông tin gói, đọc giọng và Text to Speech. Kiểm tra [gói](https://elevenlabs.io/docs/api-reference/user/subscription/get) trước mỗi lượt. Chỉ cho gói free, max_credit_limit_extension bằng 0, không cho vượt mức. Dự phòng 1 credit/ký tự, giới hạn chung theo giờ và khóa Redis theo workspace. [Giọng](https://elevenlabs.io/docs/api-reference/voices/search) lấy tối đa 100 lựa chọn đầu tiên. Mặc định Flash v2.5, hỗ trợ Eleven v3, tiếng Việt. [TTS](https://elevenlabs.io/docs/api-reference/text-to-speech/convert) trả PCM 16 kHz. Số dư được hiển thị ở lần kiểm tra kết nối gần nhất. [Gói miễn phí không dùng thương mại](https://elevenlabs.io/docs/help-center/legal/can-i-publish-the-content-i-generate-on-the-platform).

## 29/12/2026 · S04–S06 · Hồ sơ series và prompt ảnh

sequence gửi hồ sơ series của tập trong mỗi lượt đã xác nhận. Các trường cast, setting và look mô tả nhân vật, bối cảnh và phong cách. Prompt yêu cầu nối trạng thái đạo cụ, hướng nhìn và hành động theo previous, thay góc theo ý kể. Kiểm tra hình thật vẫn cần thiết.

## 29/12/2026 · S01–S03 · Phân cảnh linh hoạt

Chế độ sequence gửi từng đoạn lời kể sau khi xác nhận. AI trả vị trí kết thúc từng cú máy, chương, cảnh, mô tả ảnh và chuyển động. Ứng dụng lấy lời kể từ nguồn. Các mốc phải tăng dần, phủ đủ đoạn và mỗi cú máy AI tối đa 35 từ. Khi lỗi, giữ các đoạn hợp lệ để lưu và tiếp tục. Giữ FREE_ONLY.

## 29/12/2026 · G03–G06 · Google Flow local

Trên máy Windows đã chuẩn bị, `scripts/start-local-https.ps1` gọi `scripts/start-gflow.ps1` khi có venv riêng trong `%LOCALAPPDATA%\NextSocial-Flow-Check`. Yêu cầu thư mục có ACL riêng, gflow-cli 0.124.0 và hồ sơ ns-check đăng nhập sẵn. Không tự cài CLI hoặc sao chép phiên Google. Dùng https://localhost:44409, tải lại Studio sau khi dịch vụ sẵn sàng. Nếu tiến trình đã chạy, lệnh khởi động không nạp lại mã mới.

Ảnh chạy tuần tự theo cảnh, chỉ gửi khi đọc được giá 0 và x1. Duyệt bộ ảnh trước khi gửi từng clip. Video mặc định 0, có thể chọn trần 10, 20 hoặc 50 credit và xác nhận từng lần. Dừng hàng đợi không thu hồi yêu cầu Google đã nhận. Kiểm tra Flow trước khi thử lại.

## 28/12 · OpenAI trong Video Studio

Khi model Gemini ưu tiên không khả dụng, Studio xét GPT-5.4 cho kịch bản, GPT-5.4 mini cho chỉ dẫn hình ảnh và chuyển động, GPT-5.4 nano cho ý tưởng và caption. Mini cũng dự phòng kịch bản và nội dung ngắn. Xem thứ tự chính xác trong priorities của packages/contracts/src/ai.ts. Studio chỉ tự chọn các ID OpenAI văn bản đã khai báo cho từng nhiệm vụ. Không dùng model văn bản để sinh ảnh.

Ba model này có trong danh sách kết nối local, chưa được mở trong FREE_ONLY. Theo tài liệu về [GPT-5.4](https://developers.openai.com/api/docs/models/gpt-5.4), [Mini](https://developers.openai.com/api/docs/models/gpt-5.4-mini) và [Nano](https://developers.openai.com/api/docs/models/gpt-5.4-nano), cả ba không hỗ trợ Free tier. Không suy ra quyền chạy từ danh sách model. Nhà cung cấp AI hiển thị trạng thái theo từng ID. Gateway kiểm tra chi phí, quyền và xác nhận trước khi gửi.

## 28/12 · Chọn model tự động trong Video Studio

Video Studio tự chọn model theo tác vụ. Các hướng dẫn chọn model thủ công trên từng cảnh và chạy Qwen bên dưới thuộc bản cũ. AI Playground vẫn cho phép thử từng model và quản lý danh sách bị tắt.

| Tác vụ | Ưu tiên ban đầu |
|---|---|
| Kịch bản và phân cảnh | Gemini 3.8 Flash, sau đó 3.6 Flash và nhóm Flash Lite |
| Chỉ đạo hình, mô tả ảnh và chuyển động | Gemini 3.6 Flash, sau đó nhóm Flash Lite |
| Ý tưởng và caption riêng | Gemini 3.5 Flash Lite, sau đó 3.1 Flash Lite |
| Sinh ảnh | Chỉ API ảnh được phép. Google Flow vẫn là thao tác riêng |
| Đọc lời | Tệp âm thanh người dùng cung cấp |

Đây là thứ tự ưu tiên kỹ thuật, chưa đo chất lượng trên bài thật. Nếu hết danh sách ưu tiên, xét mặc định workspace rồi các model tương thích khác theo ID. Chỉ dùng danh mục cloud miễn phí của workspace. Trước mỗi yêu cầu, đọc lại studio-ai/models và bỏ model bị tắt, tạm dừng, hết hạn mức ngày, phút hoặc thiếu phần dự trữ token. Máy chủ vẫn kiểm tra quyền, chi phí và giữ hạn mức nguyên tử. Chỉ gửi tới model đã được xác nhận. Khi hạn mức đổi sau xác nhận, dừng và để người dùng thử lại. Không tự gửi lại sang nhà cung cấp khác.

StudioPlan vẫn nhận được bản cũ. Lưu chỉ dẫn mới dùng studioInitial và sáu overrides rỗng để không ghim model. Giữ nguyên nguồn gốc từng kết quả AI đã tạo.

## 28/12 · Rút gọn Studio và đối chiếu nội dung

Trong chế độ story, mustCover là các ý chủ bài yêu cầu. Khi bỏ trống, model được yêu cầu tự đặt 3–6 câu hỏi cốt lõi. Mỗi ý có cảnh và câu trích từ lời đọc. Câu không tồn tại trong cảnh thực tế, kể cả khi AI đề xuất khác cảnh đã khóa, được hiển thị thiếu. Lần viết sau ưu tiên missingFromPreviousDraft. Trình biên tập đối chiếu chuỗi văn bản và cho phép gắn thủ công. Người biên tập quyết định chất lượng và độ đúng. Trích đoạn article chỉ gửi nếu đã chọn và chỉ với ideas hoặc story. Có thể sửa trích đoạn riêng. Tổng dữ liệu gửi giới hạn 7200 ký tự, không tự cắt bài. Dữ liệu đã gửi được lưu theo nguồn gốc phiên bản khi lưu nháp.

## 28/12 · Prompt Video Studio v2

Các mẫu prompt dùng chung tại packages/contracts/src/ai.ts. Skill đã lưu vẫn được dùng. Chế độ ideas, story và shot dùng chung creativeSchema và providerInstruction giữa API và hộp thoại. Một lần xác nhận cho mỗi yêu cầu, không tự gọi tiếp. Dữ liệu nhập được chuyển dưới dạng văn bản. Kiểm tra nội dung chưa có nguồn trước khi duyệt. Thang tự rà soát là chỉ dẫn cho model. Gói đăng bài là bản gợi ý ở thời điểm sinh kịch bản, cần xem lại nếu đã sửa cảnh. Âm thanh là chỉ dẫn, chưa render. Bản dựng dùng đúng 6 × 10 giây.

## 28/12 · Studio và Playground chỉ dùng API

Studio dùng STUDIO_API_ENABLED trong compose.ai.yaml. Gateway yêu cầu model API nằm trong danh sách cho phép, FREE_ONLY, hạn mức và xác nhận trước khi gửi. Không có đường gọi suy luận local. Các dịch vụ cũ thuộc profile legacy-local, đã dừng. Giữ file model và lịch sử để tránh mất dữ liệu. Các mục mô tả chạy Qwen, LCM hoặc Piper bên dưới chỉ còn giá trị lịch sử.

Ưu tiên Gemini 3.5 Flash Lite khi chưa chọn API. Giữ các lựa chọn API đã lưu. Nếu khóa hết thời hạn kiểm tra 24 giờ, vào Nhà cung cấp AI để kiểm tra lại. Khi thiếu API ảnh, dùng Google Flow hoặc tải ảnh. Giọng đọc dùng tệp. Kiểm tra chất lượng phân cảnh bằng mẫu Mandela trên API đã chọn, không so sánh model local.

## Gemini Free Tier · 28/12/2026

Chủ dự án xác nhận khóa thuộc project nextsocial-ai. Dựa trên ảnh Rate Limit, mỗi model 3.5 Flash Lite và 3.1 Flash Lite có 15 lượt/phút và 500/ngày. Mỗi model 3.8 Flash, 3.6 Flash, Helium và 4 Hydrogen có 5 lượt/phút và 20/ngày. Cả sáu có 250.000 token đầu vào/phút. Không cộng dồn các giới hạn thành cam kết. Không có hạn mức Nano Banana trên project này.

Redis giới hạn theo workspace và model cho cả Studio và Playground, trong cửa sổ trượt 60 giây và ngày Thái Bình Dương. Dự trù 12.000 token đầu vào/lượt cho văn bản ngắn kèm schema. Vẫn áp dụng mức chung STUDIO_AI_LIMIT theo giờ. Lượt đã gửi có thể tính cả lỗi, replay cùng runId dùng lại kết quả. Google trả 429 thì tạm dừng model 60 giây. Xem [mức thực tế](https://aistudio.google.com/rate-limit) nếu có ứng dụng khác dùng chung project. Không mở cloud nếu thay đổi billing.

Trong Playground, chọn model dự phòng theo lần thử. Chỉ thêm một lần khi gặp WAITING_QUOTA và chưa chọn model đó trong nhóm. Vẫn xác nhận riêng trước mỗi lần gửi cloud. Không dùng dữ liệu nhạy cảm. Studio tạm dừng model Gemini 60 giây khi gặp WAITING_QUOTA hoặc UNAVAILABLE. Lần bấm tiếp theo sẽ tìm model phù hợp và xin xác nhận trước khi gửi. Đổi khóa làm đổi revision, cần xác minh lại. Xem hướng dẫn AI-08 bên dưới.

## Thử model trong AI Playground

Vào **Nội dung → AI Playground** bằng Owner hoặc Admin. Chọn **Prompt hình ảnh**, nhập mô tả và chạy tối đa 4 model lần lượt. Mỗi model dùng một lượt riêng theo hạn mức Studio. So sánh thời gian, token nếu có và nội dung. Chọn **Dùng prompt tạo ảnh**, kiểm tra lại địa danh, chủ thể và màu sắc trước khi chạy. Có thể tải ảnh hoặc đặt model mặc định theo tác vụ. Không lưu vào bài và không đăng.

Bật/tắt có hiệu lực toàn workspace. Đổi mặc định trước khi tắt model đang dùng làm mặc định. Danh sách thử chỉ có các model vượt qua kiểm tra của máy chủ. Lưu API key và kiểm tra kết nối chưa cấp quyền sinh nội dung. Nếu danh sách cũ thiếu GPT Image, kiểm tra lại kết nối rồi xác minh quyền cho model mới theo các bước bên dưới.

Tuyến tạo ảnh hỗ trợ ứng viên [GPT Image](https://developers.openai.com/api/docs/guides/image-generation) và [Gemini Image](https://ai.google.dev/gemini-api/docs/image-generation), gồm tên Gemini chứa nano-banana. Tên model chỉ giúp chọn adapter. Khả năng gọi thật và giá cần xác minh riêng. Chưa có chế độ trả phí.

## AI-08 · Nhà cung cấp AI

Mở **Nhà cung cấp AI** trong workspace với quyền Owner hoặc Admin. Trang cho biết lượt đã đặt theo giờ UTC, tổng token được model báo cáo và phí API theo chính sách. Redis giữ bộ đếm tạm thời, không thay thế dữ liệu thanh toán. Lượt ảnh và giọng không có số token. Số token cũ trước khi nâng cấp chưa được tính.

1. Lưu khóa OpenAI, Anthropic hoặc Google Gemini bằng HTTPS. Trình duyệt xóa trường nhập khi gửi, máy chủ lưu bản mã AES-256-GCM gắn với workspace và provider. Không dán khóa vào chat. Gỡ chỉ xóa bản mã trong DB hiện hành. Thu hồi khóa tại nhà cung cấp nếu cần.
2. Bấm **Kiểm tra kết nối** và xác nhận để gửi khóa tới endpoint danh sách model tương ứng. Mỗi lần chỉ đọc trang đầu và lọc ứng viên văn bản và ảnh, tối đa 100. Có tên trong danh sách chưa đảm bảo gọi được model. Kiểm tra thất bại vô hiệu hóa kết quả cũ. Tham khảo [OpenAI](https://developers.openai.com/api/reference/resources/models/methods/list), [Claude](https://platform.claude.com/docs/en/api/models/list), [Gemini](https://ai.google.dev/api/models).
3. Mặc định không có tuyến cloud nào được phép sinh nội dung. Máy chủ phải xác minh tài khoản có chặn chi tiêu cứng bằng 0 và model miễn phí trước khi chỉ định STUDIO_VERIFIED_FREE. Nếu chưa chứng minh được thì giữ trống. Ứng dụng không tự xác minh hóa đơn. Danh sách gồm các mục `workspaceId:revision:provider:modelId` cách nhau bằng dấu phẩy, revision hiển thị sau khi kiểm tra. Lưu hoặc gỡ khóa đổi revision. Kiểm tra kết nối cùng khóa giữ nguyên revision, cập nhật danh sách và thời điểm kiểm tra. Kiểm tra thất bại khóa các model cho tới khi thành công. Kết quả hết hạn sau 24 giờ. Nạp lại cấu hình API và mở lại Studio khi thay đổi. Không bật tuyến trả phí.
4. Studio chỉ cho phép model cloud văn bản và ảnh đã xác minh. Xem nội dung trước khi xác nhận gửi từng lần. Không tự đổi tuyến khi lỗi. Các adapter dùng [OpenAI Chat Completions](https://developers.openai.com/api/reference/resources/chat/subresources/completions/methods/create), [Anthropic Messages](https://platform.claude.com/docs/en/api/messages/create) và [Gemini generateContent](https://ai.google.dev/api/generate-content). Đã thử ngoại tuyến với phản hồi mẫu. Chưa kiểm chứng qua tài khoản thật.

Trên máy mới, overlay compose.ai.yaml đọc `.local/ai/vault.env` riêng cho API. Tạo STUDIO_VAULT_KEY bằng 32 byte ngẫu nhiên dạng hex chữ thường, giới hạn quyền file và sao lưu bí mật riêng. Không thay khóa khi còn bản mã. Biến môi trường có thể được quản trị viên Docker đọc. Nếu không có khóa thì vẫn dùng được model local.

## AI-07 · Sử dụng model trên máy

Mở **Nội dung và lịch → Studio → Sáng tạo với AI local**. Mỗi bài lấy cấu hình workspace khi mở. Owner/Admin có thể bấm **Lưu mặc định workspace** để dùng lựa chọn cấp bài cho các lần mở sau. **Dùng mặc định workspace** bỏ tùy chỉnh của bài và cảnh trong tab. Thao tác đổi model chỉ áp dụng lần tạo tiếp theo.

| Tác vụ | Cách dùng |
|---|---|
| Kịch bản | Chọn Qwen3 1.7B hoặc 0.6B rồi nhập chủ đề. Một lượt tạo 6 lời, 6 mô tả và caption ban đầu. |
| Viết lại caption | Chọn model riêng và dùng toàn bộ lời hiện tại. |
| Viết lại mô tả ảnh | Dựa trên lời cảnh đang chọn. Tạo ảnh lại nếu muốn dùng mô tả mới. |
| Chuyển động | Dựa trên lời và mô tả ảnh. Sao chép cho Flow, tải ảnh và [nhập MP4](VIDEO_ENGINE.md) thủ công. |
| Ảnh và giọng | LCM DreamShaper v7 và Piper vais1000. Chọn tự nhập để bỏ qua phần đó khi tạo hàng loạt. |

Trong **Chọn riêng model cho cảnh**, thay model cho một tác vụ hoặc chọn lại **Theo bài**. Bấm **Lưu model và prompt của bài** để giữ mô tả, chỉ dẫn chuyển động và lựa chọn riêng theo cảnh. Cấu hình này dùng chung cho người có quyền sửa bài và độc lập với phiên bản dựng. Lưu bản dựng riêng để giữ ảnh, lời, giọng và clip. Không dùng CLI Google. Hai Qwen dùng chung khóa CPU văn bản. Không tự chuyển model nếu hết lượt hoặc model lỗi. Mỗi API call đã gửi đến model tính một lượt.

## Hướng mở rộng

Các yêu cầu sau mô tả đích mở rộng, bao gồm provider cloud chưa tích hợp.

- Tách viết kịch bản, caption, mô tả ảnh, tạo ảnh, mô tả chuyển động, ảnh thành video và đọc lời. Hiện Qwen trả chung nhiều trường. Khi người dùng chọn model khác cho caption hoặc mô tả, chỉ yêu cầu tạo lại trường đó.
- Mỗi tác vụ có mặc định của workspace. Cho phép chọn riêng trên bài, từng cảnh và từng lần chạy theo thứ tự ưu tiên từ cụ thể đến chung. Hiện tên model thực dùng, nguồn cấu hình và nút trở về mặc định. Đổi mặc định chỉ áp dụng cho lượt mới.
- Chỉ hiện lựa chọn phù hợp với loại đầu vào, đầu ra, thời lượng và tỷ lệ khung. Khóa lựa chọn trả phí trong FREE_ONLY và nêu lý do. Không tự gửi tài nguyên ra ngoài, đổi model hay chuyển sang trả phí. Khi thiếu quyền, hạn mức hoặc thông tin giá, dừng trước khi gọi.
- API kiểm tra ID model theo danh mục máy chủ và chốt provider, model, phiên bản cấu hình, thông số và ước tính phí cho mỗi lượt. Khóa API chỉ ở backend. Kiểm tra lại quyền, chính sách và ngân sách trước khi worker gọi provider. Nếu tuyến bị tắt thì giữ bản cũ và yêu cầu chọn lại.
- Nghiệm thu bằng cách đổi model tạo ảnh trên một cảnh, đổi riêng model chuyển động trên cảnh khác và kiểm tra các kết quả không liên quan giữ nguyên. Kiểm tra cả tình huống đổi mặc định khi đang chạy, từ chối gửi ảnh đi và tắt adapter cloud. Xem [luồng clip](VIDEO_ENGINE.md).

## Video Studio local · 28/12/2026

Vào **Nội dung và lịch**, tạo bài hoặc chọn bài đang có, chọn **Tạo video 60 giây trong Studio**. Với bài dạng thẻ chữ bấm thêm **Tạo video 60 giây**. Mở **Sáng tạo với AI local**.

1. Nhập chủ đề và dữ kiện cần giữ, theo đúng thứ tự. **Viết kịch bản 6 cảnh** dùng Qwen3 đã chọn để soạn lời, mô tả hình, caption và hashtag. Chủ đề gửi đến model chỉ là nội dung trong ô này. Đợi kết quả trước khi tiếp tục.
2. Kiểm tra lời 6 cảnh, từng mô tả ảnh và caption. Model nhỏ có thể bỏ sót chi tiết hoặc đưa ra thông tin sai. Dùng mô tả ảnh tiếng Anh với chủ thể và góc chụp cụ thể. Bấm từng thẻ 01–06 để xem và thay mô tả. Mô tả sửa tay được gắn vào ảnh khi tạo ảnh mới.
3. **Tạo ảnh và giọng còn thiếu** chạy tuần tự từng cảnh. Tệp thủ công có sẵn được giữ. Có thể dừng, tiếp tục bù các tệp thiếu hoặc tạo lại một ảnh hay một giọng. Khi dừng, model có thể vẫn hoàn tất lượt hiện tại. Ảnh do LCM DreamShaper v7 INT8 dựng ở 320 × 512, Studio cắt giữa và đổi sang JPEG dọc 720 × 1280. Piper đọc tiếng Việt bằng giọng VAIS 1000. Giọng quá 10 giây cần rút gọn lời rồi đọc lại. Sửa phụ đề sẽ bỏ giọng Piper của riêng cảnh tương ứng.
4. Nghe thử, kiểm tra hình, nội dung, quyền sử dụng và xác nhận trước **Lưu 6 cảnh**. Bản nháp chưa lưu nằm trong tab hiện tại. Lưu cảnh hoặc thay caption tạo phiên bản cần duyệt lại. Tiếp tục theo [hướng dẫn xuất MP4](VIDEO_ENGINE.md).

### Cài đặt trên máy khác

Cần Docker Compose v2, Python 3.11 trở lên và curl. Chạy tại gốc dự án sau khi chuẩn bị môi trường HTTPS local. Tải model một lần, cần khoảng 4 GB cho trọng số cùng dung lượng dành cho Docker. Máy thử có 8 CPU logic cấp cho Docker và khoảng 11,6 GiB RAM cho Docker. Quá trình tạo nhiều ảnh có thể dùng gần 5 GiB riêng cho dịch vụ media.

```powershell
python scripts/ai-models.py
if ($LASTEXITCODE) { throw "Model download failed" }
docker compose --env-file .local/p1-takeover/.env -f compose.yaml -f compose.ai.yaml build api studio-media
if ($LASTEXITCODE) { throw "Image build failed" }
New-Item -ItemType File -Path .local/ai/enabled -Force
```

Sau đó chạy launcher HTTPS của dự án. Khi dùng callback TikTok Web tạm cần bảo đảm giá trị chuyển hướng hiện hành được chuyển vào Compose. Tệp đánh dấu chỉ điều khiển launcher. Nếu dùng lệnh Compose trực tiếp, thêm `-f compose.ai.yaml` sau các file cấu hình hiện tại. Khi bỏ overlay cần tạo lại API và dừng riêng hai container model. Không dùng thao tác xóa volume.

- [Qwen3 1.7B](https://huggingface.co/Qwen/Qwen3-1.7B-GGUF) và [Qwen3 0.6B](https://huggingface.co/Qwen/Qwen3-0.6B-GGUF) chạy bằng llama.cpp. [LCM DreamShaper](https://huggingface.co/OpenVINO/LCM_Dreamshaper_v7-int8-ov) chạy bằng OpenVINO GenAI. [Piper VAIS 1000](https://huggingface.co/rhasspy/piper-voices/blob/main/vi/vi_VN/vais1000/medium/MODEL_CARD) dùng dữ liệu VAIS 1000. Xem thẻ model, nguồn dữ liệu và điều kiện ghi công trước khi phân phối. Trọng số nằm trong `.local/ai/models`, không đưa vào source.
- Ba dịch vụ suy luận được nối với API qua mạng Docker nội bộ riêng. Không mở cổng model ra máy chủ, không chuyển sang cloud khi lỗi. Danh sách model hợp lệ giới hạn theo tác vụ trong [adapter](../apps/api/src/modules/ai/local.ts). Chi phí API bằng 0. Hạ tầng vẫn tiêu thụ CPU, RAM và điện. Luồng local không cần khóa API bên ngoài.
- `STUDIO_AI_LIMIT` do người vận hành đặt theo workspace cho mỗi giờ UTC, mặc định 60, phạm vi 0–1000. Một bản đủ 6 cảnh cần 13 lượt nếu tạo đúng một lần. Tất cả workspace dùng chung một lượt chạy văn bản và một lượt media đồng thời. Redis giữ chỗ trước khi gọi model, lưu kết quả theo runId 15 phút. Lượt đã gửi vẫn tính khi lỗi hoặc bị dừng. Reset Redis có thể xóa số đếm. Không dùng làm sổ thanh toán.
- Bản thử giữ người duyệt và luồng xuất tay của A04. Chưa có tìm kiếm web, video sinh chuyển động, nhân bản giọng hay tự đăng. Các mục dưới đây là thiết kế dài hạn.

## Thiết kế mở rộng

Tách provider, model ID, nhiệm vụ và cấu hình. Không coi tên ứng dụng chat là model ID. Chỉ kích hoạt sau khi xác minh kết nối, loại đầu vào/ra, quyền, hạn mức, giá, ngày cập nhật và phiên bản adapter.

1. Áp dụng cấu hình từ node → workflow → chiến dịch → kênh → nhóm → workspace. Chính sách chi tiêu cấp trên là giới hạn cứng. Nếu nhiều nhóm cùng cấp xung đột, báo yêu cầu chọn cấu hình rõ ràng.
2. Lọc model theo loại tác vụ, khả năng xử lý ngôn ngữ, độ dài ngữ cảnh, cấu trúc đầu ra, trạng thái kết nối và quyền xử lý dữ liệu. Claude có thể làm provider, điều phối hoặc chuyên gia cho kịch bản, cảnh, prompt và phân tích. Dùng adapter chuyên dụng cho ảnh, giọng, video và FFmpeg cho dựng.
3. Free Only chỉ chọn tuyến có chi phí API xác định bằng 0 và quota còn đủ. Giá hoặc quota chưa biết thì không sử dụng tuyến đó. Free First chỉ chuyển trả phí nếu đã được bật và giữ chỗ ngân sách thành công. Tính cả chi phí lần thử lại và lần điều phối.
4. Giữ chỗ nguyên tử trước mỗi request. Đối soát usage thực tế một lần theo event ID. Timeout chưa rõ chi phí thì giữ trạng thái chờ đối soát. Nếu hết lựa chọn, trả WAITING_QUOTA hoặc NEEDS_CONFIGURATION. Tránh lặp vô hạn.
5. Ghi lý do chọn hoặc loại, model ID, phiên bản Skill, số token, thời gian và chi phí. Không lưu khóa API. Gắn nhãn estimated cho số ước tính.

Thử nghiệm bắt buộc gồm cấu hình Claude ưu tiên nhưng chưa rõ phí, tuyến miễn phí hết quota, lỗi 429, hai worker tranh ngân sách và phản hồi JSON sai schema. AI nội bộ có thể có chi phí hạ tầng dù phí API bằng 0.
