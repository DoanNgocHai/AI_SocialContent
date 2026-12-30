> Cập nhật P1 ngày 24/12/2026. Xem [runtime đã kiểm tra](../P1_LOCAL.md) và [giới hạn](../../reports/P1.md). Các mô tả chưa có ứng dụng bên dưới thuộc thời điểm phát hành starter v3.

## 31/12/2026 · TEP-14 đến TEP-16 · Cảnh nói 10 giây

Chạy pnpm --filter @ns/contracts build rồi pnpm test:tep. Bài scene-performance.mjs dùng giọng và motion mô phỏng để thử đổi khung, đổi động tác và từ chối giọng sai mã. Để xuất thật, chạy node scripts/muop-preview.mjs --pair sau khi test tạo robot-sheet.png. Dùng Piper tiếng Việt với lời trong tests/integration/performance.mjs để tạo .local/tep-test/muop-rig/voice.wav dài 0,5–10 giây. Chạy node tests/integration/performance.mjs với Chrome, FFmpeg và ffprobe. Kiểm tra duyệt lại sau khi chỉnh, hủy, xuất lại, tải file, 300 khung hình và độ trễ giữa hai đường âm thanh. Kiểm tra bằng mắt riêng vì căn âm thanh không đo độ tự nhiên của môi.

## 30/12/2026 · V13 kiểm thử xuất phụ đề theo lời đọc

Worker dùng target karaoke và đọc model CTranslate2 của Faster Whisper small qua NS_WHISPER_DIR. Mặc định thư mục .local/models/whisper-small chứa model.bin, config.json, vocabulary.txt và tokenizer.json của Systran/faster-whisper-small, snapshot 536b0662742c02347bc0e980a01041f333bce120. Không gửi tiếng nói ra ngoài. Chỉ mount thư mục mô hình ở chế độ đọc. Không đặt khóa hoặc hồ sơ người dùng vào đây.

- Chạy docker build --target karaoke -t nextsocial-worker:local . và chạy kiểm thử tests/integration/word-subtitles.py trong image này với python3.11 -I, mount tệp test chỉ đọc, tắt mạng. Kiểm tra chữ không bị mất, chống chèn cú pháp ASS, khoảng nghỉ và thiếu model.
- Dùng DB thử và worker mới, chạy tests/integration/ai-browser.mjs --flow-cli --gallery --flow-files --stale-shot --studio-layout --long --karaoke. Xác nhận khung hình có từ sáng thay đổi trên nền ảnh tĩnh, phụ đề rời tiếng Việt giữ nguyên và không bật mặc định, không chồng chữ khi xem trước, số khung hình và âm thanh đúng.
- Khi xuất thật, kiểm tra trên bản lưu mới. Tệp đã xuất được giữ nguyên theo revision. Mốc sáng do model ước lượng. Khi không có giọng, dài hơn 29 giây một cảnh, mật độ từ quá cao hoặc không căn được, hiển thị từng cụm trắng. Nếu tiến trình Python không chạy được, worker giữ đường xuất phụ đề rời.

## 30/12/2026 · V10 tải Omni 720p từ Flow

Tạo Omni Flash 1.2 360p như cũ với trần đã duyệt. Cùng phiên ns-check, giữ video.mp4, đối chiếu ffprobe với yêu cầu 3–10 giây và kiểm tra mục 720p của đúng clip. [Bảng giá Flow](https://support.google.com/flow/answer/16526234?hl=en) ngày 30/12 quy định nâng cấp Omni 1–10 giây miễn phí cho Plus, Pro, Ultra. Menu Plus thực tế chỉ ghi “720p Đã tăng độ phân giải”, không hiện con số. Kiểm tra lại quy tắc khi giá hoặc giao diện đổi. Nếu nhãn lạ, có phí, tải lỗi, sai kích thước, lệch thời lượng hoặc quá 15 MiB thì dùng bản gốc. Không tự tạo lại. Cần ffprobe trên PATH.

Chạy scripts/flow-720.ps1 để liệt kê cục bộ. Thêm -JobId UUID để yêu cầu xuất một clip đã có, khi người dùng cho phép và hồ sơ rảnh. Đối chiếu SHA-256 với omni.json hoặc lịch sử CLI cũ. Tệp video-720p.mp4 nằm cạnh video.mp4 trong thư mục jobs của NextSocial-Flow-Check. Với clip cũ, dùng chức năng nhập MP4 của cảnh để thay nếu cần. Không tự thay bản đã lưu trong Studio.

17 test đạt với Python gflow 0.124.0 -I -X utf8 -m unittest discover -s infra/flow-trial. Thử thật đúng một clip cũ từ 360×640 lên 720×1280, 4 giây, SHA-256 gốc không đổi. Không đo chênh lệch số dư. Chưa thử tạo lô tính phí kèm xuất tự động trên tài khoản thật.

## 30/12/2026 · V10 dùng chung phiên Flow cho lô clip

Studio nhận X-Flow-Video-Batch từ dịch vụ 44410. Lô từ hai clip Omni hoặc Veo Lite dùng một tiến trình, một FlowApiClient và một dự án. Mỗi clip có tệp khung đầu riêng, được kiểm tra trần và lưu tuần tự. Phiên đóng khi kết thúc, lỗi, dừng sau clip hoặc sau 90 giây chờ việc tiếp theo. Nếu mất phiên, lần mở tiếp theo dùng dự án mới. Vẫn xác nhận từng lô và giữ chỗ từng lượt Omni. Không tự thử lại khi có lỗi.

Local batch-02160623, web và dịch vụ đã cập nhật, HTTP 200. Web typecheck, Biome, Docker build, 15 test qua Python của gflow 0.124.0 với -I -X utf8 -m unittest discover -s infra/flow-trial và ai-browser.mjs --flow-cli --gallery --clips --flow-files --stale-shot --studio-layout --omni đạt. Thử ngoại tuyến 17 clip Omni, 2 Veo, chặn sai trần và kiểm tra đóng phiên. Chưa đo tốc độ hoặc tạo clip thật bằng bản mới. Lô cũ có 9 lượt thành công, lượt thứ 10 báo ui-selector-drift. Kiểm tra Flow trước khi xác nhận tạo tiếp.

## 30/12/2026 · Dự toán clip Omni Flash 1.2

Trong Duyệt ảnh, Clip còn thiếu chỉ tính ảnh đã duyệt chưa có clip. Mặc định Veo Lite với trần 0. Omni 360p chỉ làm tròn lên theo từng khung từ 3 đến 10 giây. Khung dài hơn giữ hình cuối, clip thừa được cắt khi ghép. [Bảng giá Google Flow](https://support.google.com/flow/answer/16526234?hl=en) hiện tính 1 credit/giây trong khoảng này. Dự toán chỉ gồm một kết quả mỗi ảnh, chưa gồm tạo lại, ảnh, nâng độ phân giải hoặc phần đã chi.

Mỗi lô Omni phải xác nhận tổng trước khi gửi. Dịch vụ 44410 kiểm tra lịch thời lượng, thứ tự, phiên, dự án và không gửi lại vị trí đã giữ. CLI nhận trần riêng từng clip. Giá không rõ hoặc vượt trần thì dừng. Nếu mất kết nối sau khi gửi, kiểm tra Flow trước khi xác nhận lô mới.

Lỗi 46 của gflow 0.124.0 là yêu cầu xác nhận tải ảnh. Tách UPLOAD_CONSENT khỏi kiểm tra giá ảnh và báo BUSY nếu hồ sơ bị khóa. Mở `scripts/open-flow.ps1` từ thư mục dự án, vào dự án trống NextSocial price check trong ns-check, chọn tải khung đầu, tự đọc và xác nhận nếu đồng ý. Đóng cửa sổ thủ công trước khi chạy lại. Omni đợi giá ổn định, dừng nếu giá thay đổi, không rõ hoặc vượt trần.

Local web consent-43549ec5 và dịch vụ 44410 đã cập nhật. Studio, API và dịch vụ trả HTTP 200. Typecheck web, Docker build, 11 test Python, clip-cost.test.mjs và Chrome ai-browser.mjs --flow-cli --gallery --clips --flow-files --stale-shot --studio-layout --omni với Flow giả lập đạt. Flow thật trên dự án trống báo 4 tín dụng cho Omni 360p x1 dài 4 giây cả khi đọc lại. Chưa tải ảnh, nhập prompt, xác nhận điều khoản hay tạo clip. Chưa kiểm chứng sau khi gắn ảnh.


## 30/12/2026 · Sửa lỗi tạo lô ảnh Windows

Tái hiện UnicodeEncodeError cp1252 khi gflow chọn model, chưa gửi. Chạy tiến trình lô với -I -X utf8 và ghi log bỏ đi bằng UTF-8. Sau sửa, một lần thử x1 báo giá 0 đi đến bước gửi, cầu nối trả 429 QUOTA và không có PNG. Không thử ảnh thứ hai. Mã cũ nhận diện quá rộng nên chưa kết luận chính xác loại giới hạn. Đã tách MODEL_QUOTA, RATE_LIMIT và FLOW_UI. Thời gian đặt lại chỉ là ước tính từ lịch sử local. Chưa xác minh lô thật thành công, lần sau cần xác nhận mới trước khi thử.

Web flow-06b32b30 và dịch vụ 44410 đã cập nhật. Tám test Python đạt. Chrome ai-browser.mjs --flow-cli --gallery --reference-voice --flow-files --stale-shot --flow-quota đạt với Flow giả lập.

## 30/12/2026 · Studio V08–V11

- V08 · Hiệu ứng Mandela dùng 2 lượt Codex và 2 lượt Antigravity. Từ 3 tài liệu, tạo bản nháp 12 dòng, 5 cảnh, 15 khung. Đã nối ví dụ dòng 9. Dòng 7 còn cần khớp với hình vẽ từ trí nhớ. Trạng thái DRAFT/SCRIPT. Đã lọc góp ý trùng dòng, loại và nội dung. Tệp local .local/v08-mandela/kich-ban.md. Không ghi vào dự án đang làm.
- V09 · Giữ tối đa 8 ảnh tham chiếu đã kiểm tra SHA-256 trong lô, dùng lại cả JPEG vừa lưu. Giữ kiểm tra phiên bản và nhân vật. Chưa đo thời gian Flow thật.
- V10 · Cho tạo clip 0 credit theo nhóm ảnh đã duyệt, bỏ qua ảnh chưa duyệt và clip đã có. Kiểm tra trần 600 ký tự trước khi gửi. Đã thử trên Chrome với phản hồi Flow giả lập, MP4 có sẵn. Chưa gửi Flow thật.
- V11 · Worker căn clip về 30 fps theo thời gian nguồn. Xem trước MP4 với phụ đề Việt theo thời lượng từng khung trước khi tải. Test Chrome, FFmpeg và ffprobe đạt với bản thử 9 khung dài 70,201 giây, gồm clip 24 fps, ảnh tĩnh, audio thử và phụ đề. Đây là bài thử tách biệt với V08.

Web và worker local media-6f67f025, API team-af7d1731. Kiểm thử ai-browser.mjs --flow-cli --gallery --flow-files riêng từng nhánh --clips, --long và --reference-voice. 29 test sequence và editorial-pipeline đạt.

## 30/12/2026 · Codex Team và tiếp tục kịch bản

Web/API team-af7d1731 và hai tiến trình CLI local đã cập nhật. Team dùng cùng điều kiện với Free/Plus/Pro, hasCredits phải là false và cả hai khung dùng dưới 95%. Antigravity còn ít nhất 10% tuần. EditorialStatus.reason có mã CODEX_* và AGY_* trong OpenAPI, vẫn đọc LIMIT cũ. Dùng Tiếp tục với cùng runId và nội dung đã lưu trong 24 giờ.

Đã kiểm tra trực tiếp quota both, không gửi prompt. 19 test, editorial-db và editorial-browser --directed trên DB riêng với AI giả lập đạt, gồm hết hạn mức giữa các bước, tải lại và giữ lượt viết. Kịch bản local còn PAUSED trước tìm nguồn, chưa thực thi AI thật.

## 30/12/2026 · Sửa phiên đăng nhập tab CLI

Web cli-8c77c9f9 và scripts/cli-accounts.mjs dùng /api/v1/cli/{workspaceId} đúng Path cookie. Bản cũ /cli/ thiếu cookie và báo nhầm quyền. Chrome --cli-settings dùng phiên DB thử và kiểm tra OWNER qua API thật, mô phỏng phản hồi CLI và đổi tài khoản. 19 test đạt. Local web và API 200, cầu nối thiếu cookie 401 và phiên giả 403. Chưa dùng phiên Chrome cá nhân.

## 30/12/2026 · Tài khoản CLI local

Cài đặt AI → Tài khoản CLI (?tab=cli). scripts/start-local-https.ps1 gọi scripts/start-cli.ps1 cho workspace editorial. Dịch vụ HTTPS 127.0.0.1:44411 kiểm tra Origin, phiên và OWNER. Đọc Codex, agy, Claude Code. Chỉ mở lệnh đăng nhập cố định khi xác nhận, không tự đăng xuất. Codex Team đã được hỗ trợ theo cập nhật bên trên. Claude xem /usage khi đăng nhập.

Web cli-5f60990a local. 19 test cli-accounts và editorial-pipeline đạt, ai-browser.mjs --cli-settings dùng mock, HTTPS thiếu cookie trả 401. Đã đọc quota thật qua snapshot(), chưa đổi tài khoản hay xác nhận OAuth thật qua web.

## 30/12/2026 · Tạo ảnh hàng loạt trong Studio

Chạy python -m unittest discover -s infra/flow-trial -p test_service.py và ai-browser.mjs --flow-cli --gallery --reference-voice --flow-files --stale-shot --studio-layout trên DB thử. Kiểm tra cùng batch, last, dừng, đổi lô và tham chiếu. Không suy ra tốc độ Flow thật từ mock.

## 30/12/2026 · V08 · Duyệt mạch kể từng cảnh

pnpm.cmd test:editorial kiểm tra ví dụ chưa rõ dù hook và nguồn đạt, truyền đề xuất vào lượt viết lại, kiểm tra lại sau khi sửa, trả nháp nếu bỏ sót, lặp cảnh, sai dòng hoặc còn lỗi. Chạy editorial-browser.mjs --directed --reopen và --directed --draft --reopen trên ns-video-test. Phản hồi CLI là fixture.

## 30/12/2026 · VieNeu bằng khóa

Bộ --eleven trên ns-video-test kiểm tra cả hai tuyến. Dùng khóa giả và mẫu WAV tổng hợp. Kiểm tra từ chối khóa sai, số dư, mã hóa, không trả key, chặn khi thiếu xác nhận token, lấy đúng audio 2,5 giây, kiểm tra lại, xóa khóa và từ chối phiên cũ. Không thử với token tài khoản thật.

## 30/12/2026 · S14 · Hai nhà cung cấp giọng đọc

Với ns-video-test, thêm -f tests/integration/compose.eleven.yaml và tạo lại API thử. Chạy node --env-file=.local/video-e2e/.env tests/integration/ai-browser.mjs --eleven. Mock chặn cả hai nhà cung cấp. Kiểm tra bộ lọc, phát mẫu MP3 bằng bàn phím, ngăn đường dẫn ngoài, 429, WAV sai, chuyển WAV 24 kHz sang PCM 16 kHz, chặn phiên bản cũ, khôi phục kết nối ElevenLabs và quyền. Bỏ override, tạo lại API thử rồi kiểm tra --flow-cli --gallery --reference-voice --flow-files --stale-shot. Không dùng token thật trong bài tự động.

## 30/12/2026 · V04–V07

Dùng cấu hình ns-video-test và NODE_PATH như phần dưới. Không dùng tài khoản thật cho các lệnh này.

```powershell
pnpm.cmd test:editorial
python -m unittest discover -s infra/flow-trial -p test_service.py
node --env-file=.local/video-e2e/.env tests/integration/ai-browser.mjs --flow-cli --gallery --reference-voice --flow-files --stale-shot --studio-layout
```

Cờ --reference-voice kiểm tra ảnh mẫu theo nhóm nhân vật, bỏ cảnh cận tay, từ chối gửi giọng, dừng sau lỗi 429, tiếp tục từ phần thiếu và đọc lại 9 thời lượng đã lưu. Các tệp đầu vào Flow cục bộ theo --flow-files. Phản hồi Flow và ElevenLabs do bài thử cung cấp, upload và lưu qua API thật của cụm thử. Chạy --clips và --long ở hai lượt riêng vì có ràng buộc revision khác nhau.

## 30/12/2026 · Studio V01–V03

Dùng ns-video-test và Chrome theo phần dưới. Chạy các lệnh từ thư mục gốc. Cờ --directed dùng phản hồi CLI thử với 6 dòng và 7 khung. Cờ --stale-shot đổi prompt ở bản khác trong lúc chờ ảnh và xác minh không tải lên kết quả cũ. Cờ --long cần worker thử riêng và dịch vụ FFmpeg trong Docker. Không trỏ worker vào Redis đang dùng.

```powershell
pnpm.cmd test
node --test tests/integration/direction.test.mjs
pnpm.cmd test:editorial
$env:NODE_PATH=(Resolve-Path .local/tools/node_modules).Path
node --env-file=.local/video-e2e/.env tests/integration/editorial-browser.mjs --directed
pnpm.cmd test:studio
node --env-file=.local/video-e2e/.env tests/integration/ai-browser.mjs --flow-cli --gallery --stale-shot --clips --flow-files --studio-layout
node --env-file=.local/video-e2e/.env tests/integration/ai-browser.mjs --flow-cli --gallery --flow-files --long
```

## 30/12/2026 · Studio A01–A06

Bộ thử riêng dùng PostgreSQL ns_video_test, Redis cổng 56357 và API/web cổng 44057/33057. Không đặt mã workspace thật trong bộ thử. Sau khi khởi động stack thử và build database, chạy các lệnh sau từ gốc dự án.

```powershell
$env:NODE_PATH = "$PWD\.local\tools\node_modules"
pnpm.cmd test:editorial
node --env-file=.local/video-e2e/.env tests/integration/editorial-browser.mjs
node --env-file=.local/video-e2e/.env tests/integration/editorial-browser.mjs --directed --draft --reopen
node --env-file=.local/video-e2e/.env tests/integration/studio-history.mjs
node --env-file=.local/video-e2e/.env tests/integration/ai-browser.mjs --studio-v3
node --env-file=.local/video-e2e/.env tests/integration/ai-browser.mjs --skills-knowledge
```

Bộ thử dùng phản hồi mẫu. Với --directed --draft --reopen, Chrome rời trang khi đang xử lý rồi quay lại cùng URL dự án, nhận bản nháp cùng nguồn tham khảo và kiểm tra nhãn cần xem lại sau khi tải lại. Cần xác nhận trước một lượt thật vì tốn hạn mức. Phân biệt việc trả REVISING với một video đã qua duyệt.

## P2.1 · Studio một lượt

Sau build contracts và API, chạy `node --test tests/integration/topic-skills.test.mjs`, `node tests/integration/ai-adapters.mjs` và `node --env-file=.local/video-e2e/.env tests/integration/studio-history.mjs` trên ns_video_test. Chạy ai-browser.mjs với cùng env, lần lượt --skills-knowledge và --studio-v3 trên image thử. Kiểm tra đề bài và chỉ dẫn biên tập đang xem khớp lệnh gửi, hủy không gửi, ba hook phân biệt, khung chốt hợp lệ và mẫu sai không gửi lại. HTTP model giả lập ở trình duyệt và fetch giả lập ở API là hai kiểm thử riêng.

## P1.6 · Thử sửa skill

Chạy `pnpm preview:evolution` và `node --test tests/integration/evolution.test.mjs tests/integration/direction.test.mjs tests/integration/script-review.test.mjs tests/integration/hooks.test.mjs tests/integration/research.test.mjs tests/integration/topic-skills.test.mjs`. Xem [quy trình thử](../project/SKILL_EVOLUTION.md). Tất cả đề bài, kết quả và đánh giá dùng dữ liệu mẫu.

## P1.5 · Duyệt phân cảnh

Chạy `pnpm preview:direction` rồi `node --test tests/integration/direction.test.mjs tests/integration/script-review.test.mjs tests/integration/hooks.test.mjs tests/integration/research.test.mjs tests/integration/topic-skills.test.mjs`. Kiểm tra toàn bộ lời và thời gian từng dòng, thiếu từ, cắt giữa cụm giờ, sai bối cảnh và nhân vật, lặp hình, giả định, phiếu thiếu hoặc cũ và chỉ rõ khung cần sửa. Đây là kiểm thử mô tả, không tạo media.

## P1.4 · Vòng sửa lời ngoại tuyến

Chạy `pnpm preview:script`, rồi `node --test tests/integration/script-review.test.mjs tests/integration/hooks.test.mjs tests/integration/research.test.mjs tests/integration/topic-skills.test.mjs`. Ví dụ phải sửa dòng 4 đúng một lần, giữ các dòng khác và chờ phản biện hình. Kiểm tra giả định đổi sau duyệt, mã nguồn lạ, thiếu câu trả lời, tự duyệt, nhận xét cũ, lỗi adapter, sai dòng, quá hai vòng, thay lời và thay hình đầu. Không mở mạng hay ghi database trong bộ thử này.

## P1.3 · Hook và chủ đề What if

Đã có [hướng dẫn và quy trình ngoại tuyến](../project/WHAT_IF_HOOKS.md) từ hồ sơ P1.2 tới duyệt câu mở và kiểm tra lời chốt. Chạy `pnpm preview:hooks`. Dùng nội dung và phiếu mẫu, chưa kết nối model hay Studio. Đạt build contracts/API, 11/11 kiểm thử hooks, research và topic-skills, 32/32 backend, typecheck 8/8. Lint trả 0 với 18 cảnh báo và 228 thông tin.

Bước tiếp P1.4 thử phản biện lời kể trên cùng hồ sơ, khóa phiên bản và kiểm tra giả định với phản ví dụ. Chưa tự động cấp quyền gọi dịch vụ.

## P1.2 · Kiểm chứng nguồn mẫu

Chạy `pnpm preview:research`, rồi `node --test tests/integration/research.test.mjs tests/integration/topic-skills.test.mjs`. Kiểm tra RESEARCH khi thiếu câu trả lời về tốc độ, REVIEW khi chưa có phản biện và HOOK khi có bản duyệt giả lập hợp lệ. Không sử dụng khóa hoặc truy cập URL. Các bài còn kiểm tra sai liên kết trong phân cảnh, nguồn đăng lại, phản chứng, đổi workspace và thay phiên bản.

## P1.1 · StudioRun

Sau migrate riêng ns_video_test và build API, chạy `node --env-file=.local/video-e2e/.env tests/integration/studio-history.mjs`. PostgreSQL dùng transaction rollback, Redis thử cổng 56357 với mã ngẫu nhiên, cấu hình model và fetch giả lập. Kiểm tra sai workspace, sai mẫu, replay, mất cache, 429, lỗi mạng, dấu vân tay và cascade. Chạy cùng ai-quota.mjs với env thử, node tests/integration/ai-adapters.mjs và node --test tests/integration/topic-skills.test.mjs. Chrome --skills-knowledge xác nhận cả skillRef gửi từ Studio.

## 29/12/2026 · P0 mẫu Kiến thức

Dùng Chrome headless, playwright-core và stack ns-video-test có STUDIO_API_ENABLED trên DB ns_video_test, không trỏ sang môi trường sử dụng. Chạy `node --env-file=.local/video-e2e/.env tests/integration/ai-browser.mjs` với từng cờ `--skills`, `--skills-knowledge`, `--studio-v3`, `--sequence`. Trên máy local đặt NODE_PATH tới .local/tools/node_modules nếu cần.

Bài --skills-knowledge sửa prompt, ghim v1, lưu v2, nhân bản, bỏ ghim sau khi lưu dự án và đọc lại bản chụp từ PostgreSQL. Chặn HTTP models và creative bằng Playwright trong bước viết. Phản hồi dùng sky-example.json. Kiểm tra duy nhất một lần gửi, đúng prompt, mã mẫu, bốn phần, tám cảnh, 18 khung, lưu và tải lại bản 2. --studio-v3 kiểm tra route của auto trên DB. Kiểm thử tích hợp adapter riêng sau build API bằng `node --test tests/integration/topic-skills.test.mjs`.


## 29/12/2026 · Thùng rác Studio

ai-browser.mjs --trash kiểm tra hủy, xóa, khôi phục, tải lại, quyền, cách ly workspace, trạng thái cũ và bảo toàn nội dung. --knowledge kiểm tra nhiều chủ đề dùng chung quy tắc. Dữ liệu ví dụ chỉ nằm trong tests/fixtures. Không đánh đồng kiểm thử chỉ dẫn với kết quả model thật.

## 29/12/2026 · Kiến thức theo chủ đề

Chạy pnpm test, ai-adapters.mjs và ai-browser.mjs --knowledge trên cụm thử. Kiểm tra câu cuối, thiếu phần, trùng lời, ba chủ đề không hiển thị ví dụ riêng và kiểm tra chỉ dẫn thực gửi. Kiểm tra hồi quy pnpm test:studio. Đánh giá nội dung do model thật tạo riêng với mẫu biên soạn sẵn.

## 29/12/2026 · Thử thủ công từng model

Sau build chạy ai-quota.mjs trên Redis thử và ai-browser.mjs --probe với .local/video-e2e/.env. Mock HTTP để kiểm tra khóa theo revision, idempotency, hủy, phản hồi trống, 401/403/404/429/503, lọc model và ba chiều rộng. Không gửi yêu cầu thật.

## 29/12/2026 · Phân cảnh và giọng đọc

Chạy ai-adapters.mjs sau build API để kiểm tra gia hạn cùng khóa, kiểm tra thất bại, đổi khóa và viết phân cảnh từ chủ đề với GPT, Gemini giả lập. Trong --studio-v3, xác nhận việc chọn lại khi model đầu không khả dụng, chỉ gửi sau xác nhận mới.

Dùng DB thử, compose.eleven.yaml và --eleven để thử lỗi 402, nghe trước khi lưu, phát lại và hạn mức. --studio-v3 thay phản hồi AI trong trình duyệt và kiểm tra từ chủ đề qua lưu, tải lại. Fixture topic-output và sequence.test kiểm tra nhóm cảnh, góc máy khác nhau và định danh độc lập.

## 29/12/2026 · Ba cách kể về hiệu ứng Mandela

pnpm preview:mandela cần Node 24, playwright-core, Chrome và ffmpeg. Dựng lại 3 MP4 và 18 khung xem nhanh trong .local/mandela. Dùng cùng lời với mẫu biên tập, đồ họa Canvas và không có âm thanh. Bài mandela.test.mjs kiểm tra hợp đồng 18 shot và thứ tự lộ chi tiết. Chrome --board --example kiểm tra chọn mẫu, xem trước, nạp và độ phủ.

## 29/12/2026 · Quy tắc sản xuất theo mẫu

Bài --skills kiểm tra lưu và nạp nhịp 8 giây. --sequence và --board kiểm tra chỉ dẫn cho AI. --eleven với tests/integration/compose.eleven.yaml chỉ trên ns_video_test xác nhận mẫu dùng giọng one cho hai câu thử khi workspace dùng two. Dữ liệu giả lập không đánh giá chất lượng âm thanh.

## 29/12/2026 · Thư viện Video Skills

pnpm test:studio gồm nhánh --skills trong ai-browser.mjs. Chạy trên ns_video_test với API, PostgreSQL và Chrome. Kiểm tra tạo, nhân bản, chọn phiên bản cũ, ghim và bỏ ghim, giữ bản lưu khi trùng prompt, ghi đồng thời, quyền Creator, kênh ngoài phạm vi và chiều rộng 390/820/1440.

## 29/12/2026 · S15 · Nhân vật và bối cảnh theo shot

Chạy pnpm test:studio trên cụm thử. Nhánh --sequence kiểm tra thẻ nhân vật, đổi địa điểm, loại nhân vật khỏi prompt, gỡ thẻ, từ chối UUID không thuộc series, tải lại và cô lập kênh. Kiểm tra thủ công chất lượng tạo hình trên Flow cần được cấp quyền riêng.

## 29/12/2026 · S13 · Flow trên timeline linh hoạt

Với ns-video-test, chạy node --env-file=.local/video-e2e/.env tests/integration/ai-browser.mjs --flow-cli --gallery --studio-layout --flow-files --clips. Cần ảnh scene-1 tới scene-6 và g04.mp4 trong .local/g03-2912. Route chặn cầu nối thật. Kiểm tra hủy, trần giá, đúng ảnh shot 9, dừng, tiếp tục và bỏ qua clip đã có. Chạy riêng --flow-cli --gallery --ten để kiểm tra mốc 600 giây và vượt 1 ms. Trong infra/flow-trial chạy python -m unittest test_service.py.

## 29/12/2026 · S14 · Cài đặt AI và ElevenLabs

Với ns-video-test đã migrate, thêm -f tests/integration/compose.eleven.yaml cuối cấu hình Compose thử và khởi động lại riêng API. Chạy node --env-file=.local/video-e2e/.env tests/integration/ai-browser.mjs --eleven. Mock trong container thử kiểm tra yêu cầu tiếng Việt và trả PCM im lặng 2 giây. Kiểm tra RBAC, khóa mã hóa, gói không rõ hoặc trả phí, hết hạn mức, dữ liệu sai, tranh khóa, preview, tạo hai shot, lưu và tải lại. Bỏ override sau khi thử. Dùng --gemini để kiểm thử Playground với model giả lập.

## 29/12/2026 · S11–S12 · Clip và xuất MP4 dọc

Chạy node --env-file=.local/video-e2e/.env tests/integration/ai-browser.mjs --flow-cli --gallery --studio-layout --long trên ns-video-test. Thêm --flow-files nếu có sẵn ảnh tại .local/g03-2912. Flow được chặn và thay bằng dữ liệu thử. Chrome tải clip tổng hợp và MP4, kiểm tra số khung, thứ tự phụ đề, đoạn có tiếng, im lặng, chuyển động và giữ khung cuối. Thử gửi trùng, sai workspace và revision. Dùng riêng worker thử để kiểm tra mất tiến trình.

## 29/12/2026 · S10 · Bản thu theo shot

pnpm.cmd test:studio dùng Chrome và ns_video_test. Nhánh --studio-v3 tải coffee-0.mp3 hai lần, kiểm tra chống trùng, truy cập sai workspace, PCM lẻ byte, sửa lời, lưu và tải lại, sai digest và thời lượng, sự kiện ended và chuyển shot. Không gửi dữ liệu lên AI.

## Chạy lại Studio sau thay đổi cấu trúc

Chạy từ thư mục NextSocial với Node 24, pnpm theo package.json, Chrome và playwright-core. Trên máy hiện tại playwright-core nằm trong .local/tools/node_modules. Giữ biến môi trường của DB thử riêng. Không trỏ bài thử vào cụm đang sử dụng.

```powershell
$env:Path="$PWD\.local\tools\node_modules\node\bin;$PWD\.local\tools\node_modules\.bin;"+$env:Path
$env:NODE_PATH=(Resolve-Path .local/tools/node_modules).Path
pnpm.cmd test
pnpm.cmd typecheck
pnpm.cmd lint
node tests/integration/story-images.mjs
docker compose --env-file .local/video-e2e/.env -p ns-video-test -f compose.yaml -f .local/ai/api-only.yaml up -d --build --wait
pnpm.cmd test:studio
docker compose --env-file .local/video-e2e/.env -p ns-video-test -f compose.yaml -f .local/ai/api-only.yaml stop
```

Hai tệp .local của Compose là cấu hình thử trên máy hiện tại. Kiểm tra từng lệnh thành công trước khi chạy tiếp. test:studio chạy trình duyệt với --studio-v3 (trang dự án, tệp lời kể, bàn phím, lưu và mở lại, hai theme, ba kích thước), --sequence, --flow-cli --gallery --studio-layout, --board --example --prompt và --flow-cli. Các bài thử chặn yêu cầu tới Flow thật. Bài kiểm tra phụ thuộc Studio trong pnpm test dùng TypeScript để đọc import. Không suy ra CI hoặc khả năng đăng thật từ kết quả local.

## 29/12/2026 · S07–S08 · Tạo và duyệt ảnh phân cảnh

Trên cụm ns-video-test, dùng node --env-file=.local/video-e2e/.env tests/integration/ai-browser.mjs --flow-cli --gallery --studio-layout với PNG tạo ngay trên trình duyệt. Thêm --flow-files để dùng bộ PNG có sẵn trong .local/g03-2912. Chrome chặn đường dẫn bridge và dùng phản hồi giả lập, NestJS và DB thử thật. Thử hủy, dừng sau ảnh hiện tại, lỗi PRICE, tiếp tục sau tải lại, kiểm tra quyền ảnh, tái tạo, hoàn tác và duyệt trên timeline 9 shot. Ảnh chụp ở .local/studio-ui/gallery-*.

## 29/12/2026 · S04–S06 · Hồ sơ series và prompt ảnh

Bài --sequence kiểm tra tên hồ sơ, nhận diện trong prompt, lưu và đọc lại, dữ liệu trong các lượt AI giả lập, dùng chung giữa hai tập cùng kênh và cách ly kênh khác. Unit test sequence kiểm tra cắt cảnh và giới hạn trường cast.

## 29/12/2026 · S01–S03 · Phân cảnh linh hoạt

Chạy node --test tests/backend/sequence.test.mjs và python scripts/check_contracts.py. Trên cụm test riêng chạy node --env-file=.local/video-e2e/.env tests/integration/ai-browser.mjs --sequence. Kiểm tra phân cảnh dài, tách/gộp, giao diện hẹp, quyền, xung đột phiên bản và tiếp tục sau phản hồi AI thiếu từ. Phản hồi cloud được giả lập.

## 29/12/2026 · G03–G06 · Google Flow local

Chạy `python infra/flow-trial/test_service.py` để kiểm tra giới hạn, quyền, khóa gửi trùng và xử lý đồng thời ngoại tuyến. Với cụm DB test riêng đã dựng, chạy `node --env-file=.local/video-e2e/.env tests/integration/ai-browser.mjs --flow-cli`. Thêm `--flow-files` để phát lại 6 PNG và g04.mp4 trong .local/g03-2912. Dùng `--flow-image` riêng để kiểm tra nhánh tiện ích. Không gọi Google trong các bài này.

## 28/12 · Nhận ảnh thật và hỗ trợ gửi trên Windows 1.8.3

Thử trên Chrome thật với tiện ích 1.8.2. Studio đã có ảnh 1 nên chạy một lần cho 5 cảnh còn thiếu, giữ nguyên ảnh đầu. Cấp quyền chạy tiện ích cho tab Flow. Lệnh click trong tiện ích không tạo tác vụ ở cả 5 cảnh. Sau khi xác nhận prompt chưa được xử lý, đã dùng Windows UI Automation Invoke cho từng cảnh 2–6. Flow bắt đầu tạo, tiện ích nhận từng ảnh và chuyển cảnh, Studio hiện đủ 6 ảnh. Chưa lưu bản dựng, không tạo video. Chưa kiểm chứng một lượt 6 ảnh mới tự động từ đầu hoặc số credit thực trừ. Bản 1.8.3 đạt Biome, flow-extension.mjs với trang thử (tín hiệu xác nhận, tách thao tác Windows khỏi click tự động) và flow-windows.ps1 -CheckOnly. Chưa thử cả công cụ mới và tiện ích mới cùng nhau trên tài khoản thật.

## 28/12 · Google Flow 1.8.2 và prompt nhiều dòng

Thử trực tiếp qua Windows Accessibility trên Google Flow sau khi dừng tự điền. Prompt cảnh 1 khớp khi chuẩn hóa khoảng trắng. Đã gửi một lần, Hình ảnh x1, 2K, 9:16, giao diện báo 0 tín dụng. Tải PNG 1530 × 2720 và đối chiếu SHA-256 bản lưu local. Chưa gắn ảnh vào cảnh. Biome và flow-extension.mjs đạt trên Chromium với fixture nhiều dòng và ảnh có mô tả tách riêng, từ chối mô tả khác. Chưa kiểm chứng tiện ích mới tự gửi và nhận trên tài khoản thật.

## 28/12 · Flow 1.8.1 đọc bảng cài đặt ảnh

Đã kiểm tra cấu trúc bảng cài đặt trên tab Flow còn mở qua Windows Accessibility. Tab tác vụ cũ đã đóng. Biome và flow-extension.mjs đạt trên Chromium với trang thử bỏ qua lần mở đầu, nhãn Hình ảnh có biểu tượng ẩn và x1 dùng aria-labelledby. Chưa kiểm chứng tiện ích trên lượt thật, không gửi prompt hoặc tiêu credit.

## 28/12 · Flow 1.8.0 từ trang chủ tiếng Việt

Đã đọc nhãn và loại điều khiển thật qua Windows Accessibility trên Chrome, tạo một dự án trống và bật lại tác nhân sau kiểm tra. Không gửi prompt hoặc tiêu credit. Biome và flow-extension.mjs đạt với Chromium và trang thử tiếng Việt, cả khi bảng nổi ẩn vùng soạn, hồi quy chặn x4, video, không gửi lặp, dừng, trả ảnh. Chưa kiểm chứng tiện ích 1.8.0 gửi và nhận ảnh thật. Nếu kẹt, ghi nhận bước cuối trong Studio.

## 28/12 · Ảnh bằng credit Flow 1.7.0

Đã build Docker và chạy ai-browser.mjs --flow-image trên DB thử, kiểm tra nút credit, dừng, giữ ảnh cũ. Chromium chạy flow-extension.mjs với trang giả lập, chặn x4 và video, hai yêu cầu cùng tab, tự nhận ảnh, không gửi lặp sau reload, dừng và hồi quy luồng miễn phí. Biome không có lỗi. Local web HTTPS đã cập nhật, Studio và ready trả HTTP 200. Chưa kiểm chứng Google Flow thật, chưa tiêu credit.

## 28/12 · Khôi phục tab Flow 1.6.0

Chromium local nạp tiện ích thật với trang thử chặn mạng ngoài. tests/integration/flow-extension.mjs đạt khi giả lập mất lần nhận cảnh đầu tiên, tự phục hồi cùng tab, khôi phục hai lần chỉ có một bảng, điền ô tiếng Việt, bỏ qua ô tìm kiếm và mũi tên chưa rõ phí, nhận ảnh và video, hủy cảnh. Biome đạt trên 5 tệp. Chưa xác nhận DOM Google Flow thật.

## 28/12 · Duyệt ảnh trước khi tạo video

Chạy ai-browser.mjs --board --example --prompt để kiểm tra ảnh theo cảnh, ba kích thước màn hình, chỉnh một ảnh, hoàn tác, tạo lại và giữ ảnh cũ, chuyển bước không phát sinh yêu cầu video. --flow-image kiểm tra bỏ qua ảnh cũ, hủy và bỏ kết quả không còn phiên. flow-extension.mjs kiểm tra người dùng tự bấm tạo trên trang Flow giả lập và nhận ảnh khi data-prompt khớp.

## 28/12 · Tự động nhận ảnh Google Flow

Chạy flow-extension.mjs với PLAYWRIGHT_BROWSERS_PATH trỏ tới .local/flow-browsers. Kiểm tra nút tạo ảnh 0 credit chỉ bấm một lần, từ chối tạo video và nút có phí hoặc thiếu giá, nhận ảnh khớp, chuyển tiếp và hủy. Chạy ai-browser.mjs --board --example --prompt và --flow-image trên ns_video_test để thử phản hồi tức thì đủ sáu cảnh, giữ ảnh cũ, dừng và yêu cầu gửi video thủ công. Các trang, model và sự kiện Google đều được mô phỏng.

## 28/12 · OpenAI trong Video Studio

ai-adapters.mjs mô phỏng OpenAI Chat Completions cho ba ID GPT-5.4, mini, nano. Kiểm tra model, URL, JSON, store=false, dự phòng và khóa. ai-browser.mjs --board --example --prompt dùng danh mục mô phỏng ba ID đã tìm thấy nhưng không được phép chạy.

## 28/12 · Chọn model tự động trong Video Studio

ai-adapters.mjs kiểm tra phân loại ảnh và văn bản, khóa model, paused, RPM, TPM, RPD và hết lựa chọn. ai-browser.mjs --board --example --prompt kiểm tra cùng một bài tự chuyển giữa ba model, đổi lựa chọn khi hạn mức thay đổi, lưu nguồn gốc, hủy gửi và xác nhận chuyển động. --flow-image kiểm tra lưu chỉ dẫn và dùng lại ảnh. Các nhánh thử model local cũ không thuộc luồng API hiện tại.

## 28/12 · Đạo diễn AI trong Video Studio

Chạy ai-browser.mjs --board --example --prompt trên ns_video_test. Kiểm tra mở thẳng Đạo diễn AI, không gửi trước khi xác nhận, dữ liệu bài gốc, đổi cách kể, hoàn tác, bổ sung ý thiếu, khóa duyệt khi chưa xác nhận nguồn và lưu sáu cảnh sang Ảnh và Flow. Kiểm tra tràn chiều ngang trên 390, 820, 1440 px ở giao diện sáng và tối. Chrome lưu ảnh trong .local/ai/board-start* và board-review*. Dùng --flow-image để kiểm tra chuyển tài nguyên. Phản hồi nhà cung cấp và tiện ích là dữ liệu kiểm thử.

## 28/12 · Rút gọn Studio và đối chiếu nội dung

DB ns_video_test cô lập. Chạy tests/integration/ai-browser.mjs --board --example --prompt để kiểm tra các bước, thu gọn cảnh, phím Enter, giao diện sáng và tối của app ở 390, 820 và 1440 px, trích đoạn riêng, phát hiện câu không khớp, đổi lời, liên kết thủ công và yêu cầu viết lại. Chạy --flow-image để kiểm tra tên tệp, chuyển qua lại giữa Ảnh và Flow với Dựng video và lấy ảnh làm khung đầu. Phản hồi model và tiện ích được giả lập.

## 28/12 · Prompt Video Studio v2

Trên DB thử ns_video_test chạy ai-browser.mjs với --board --example --prompt cùng lúc. Playwright chặn các yêu cầu tạo nội dung ngay trong trình duyệt. Kiểm tra hủy gửi, xem prompt, bảo toàn lựa chọn thủ công, gợi ý theo kênh, ngữ cảnh lân cận, sửa một cảnh và lưu. ai-adapters.mjs kiểm tra đường trả dữ liệu, từ chối trùng ảnh và giữ lời khi sửa hình. Không suy ra chất lượng nội dung từ các test giả lập.

## 28/12 · Studio và Playground chỉ dùng API

Studio dùng STUDIO_API_ENABLED trong compose.ai.yaml. Gateway yêu cầu model API nằm trong danh sách cho phép, FREE_ONLY, hạn mức và xác nhận trước khi gửi. Không có đường gọi suy luận local. Các dịch vụ cũ thuộc profile legacy-local, đã dừng. Giữ file model và lịch sử để tránh mất dữ liệu. Các mục mô tả chạy Qwen, LCM hoặc Piper bên dưới chỉ còn giá trị lịch sử.

Ưu tiên Gemini 3.5 Flash Lite khi chưa chọn API. Giữ các lựa chọn API đã lưu. Nếu khóa hết thời hạn kiểm tra 24 giờ, vào Nhà cung cấp AI để kiểm tra lại. Khi thiếu API ảnh, dùng Google Flow hoặc tải ảnh. Giọng đọc dùng tệp. Kiểm tra chất lượng phân cảnh bằng mẫu Mandela trên API đã chọn, không so sánh model local.

Dùng DB ns_video_test, STUDIO_API_ENABLED=true, STUDIO_AI_LIMIT=60, không có khóa thật. Chạy ai-adapters.mjs và ai-quota.mjs, ai-browser.mjs --board --example rồi --flow-image. Các bài cũ cần suy luận local không áp dụng cho bản API.

# Kiểm thử và nghiệm thu

## Google Flow

Chạy thêm `node --env-file=.local/video-e2e/.env tests/integration/ai-browser.mjs --flow-image` cho tác vụ ảnh chưa có khung đầu, lưu chỉ dẫn, gợi ý chuyển động không ghi đè và tái sử dụng JPEG. Bài thử tiện ích kiểm tra riêng ảnh PNG và video.

Chạy `node tests/integration/flow-extension.mjs` với playwright-core và Chromium đầy đủ (channel chromium). Dùng profile tạm và trang chặn mạng bằng route, không đăng nhập Google. Chạy `node --env-file=.local/video-e2e/.env tests/integration/film-browser.mjs --motion --flow` với stack DB thử riêng. Lệnh thứ hai dùng Chrome, tín hiệu tiện ích mẫu và clip 8 giây do FFmpeg tạo. Kiểm tra sai cảnh, prompt thay đổi, lưu lại, ffprobe, hash, duyệt lại và xuất. Hai bài không xác nhận hành vi của trang Google thật.

## AI Playground

Dùng `--gemini` trong ai-browser.mjs để kiểm thử giao diện với phản hồi mẫu, hai lần xác nhận khi chuyển model, bố cục 390/768/1440. Chạy `node --env-file=.local/video-e2e/.env tests/integration/ai-quota.mjs` trên Redis test cho giới hạn đồng thời, lượt ngày và cách ly model. Không cần khóa thật.

Chạy `node tests/integration/ai-adapters.mjs` sau build để thử phản hồi mẫu. Với stack test riêng có hai Qwen và DreamShaper, Chrome và playwright-core, chạy `node --env-file=.local/video-e2e/.env tests/integration/ai-browser.mjs --playground`. Kiểm tra bật/tắt, chặn tắt mặc định, sai loại model, cloud bị khóa, bố cục, so sánh prompt, chuyển sang tạo ảnh và replay. Xem JPEG trong .local/ai để đánh giá đúng chủ thể và địa danh riêng với trạng thái HTTP.

## Studio AI trên DB thử

Tải model theo [hướng dẫn](../AI_GATEWAY.md), chạy `pnpm.cmd build` và dùng `docker compose --env-file .local/video-e2e/.env -p ns-video-test -f compose.yaml -f compose.ai.yaml up -d --build --wait --wait-timeout 240`. Không chạy đồng thời hai bộ model nếu không đủ RAM. Với Node 24, Chrome và playwright-core chạy lần lượt từ gốc dự án.

```powershell
node --env-file=.local/video-e2e/.env tests/integration/ai-quota.mjs
node tests/integration/ai-adapters.mjs
node --env-file=.local/video-e2e/.env tests/integration/ai-browser.mjs --providers
node --env-file=.local/video-e2e/.env tests/integration/ai-browser.mjs --routing
node --env-file=.local/video-e2e/.env tests/integration/ai-browser.mjs
node --env-file=.local/video-e2e/.env tests/integration/film-browser.mjs
```

Bài quota dùng Redis thật và thay fetch trong tiến trình thử lỗi 429 và JSON sai. Bài Chrome với `--routing` kiểm tra hai Qwen, cấu hình workspace, xung đột phiên bản, model sai loại, thay đổi độc lập từng cảnh, Piper và DreamShaper. Bài đầy đủ gọi ba model mặc định qua API, xác nhận nháp, thử gửi lặp, sai workspace và phiên bản, biên tập lại nội dung, lưu, duyệt, lên lịch và tải MP4. Tệp thử nằm trong `.local/ai`. Không gửi ra mạng xã hội.

## Kiểm tra A04 trên DB thử

Chạy `pnpm.cmd test` cho manifest và hợp đồng. Với Docker Compose riêng trỏ đến `ns_video_test`, đặt Node 24, `playwright-core` và Chrome trong môi trường thử. Chạy `node --env-file=.local/video-e2e/.env tests/integration/film-browser.mjs --evidence` từ gốc dự án. Cờ tùy chọn ghi `.local/a04/studio.png` và `.local/a04/coffee.mp4`. Kiểm tra tệp bằng `ffprobe -v error -show_streams -show_format -of json .local/a04/coffee.mp4`.

Bài thử tạo workspace riêng, cố ý đổi dữ liệu âm thanh cảnh 5 trong DB thử, đợi thông báo và so sánh checksum cùng phiên bản hàng PostgreSQL trước và sau retry. Sau đó thay ảnh, tệp giọng và phụ đề cảnh 5 qua Chrome, kiểm tra duyệt lại, từ chối tải, xuất và lên lịch sai phiên bản. Cuối cùng đưa lịch thử về thời điểm đã đến hạn và so sánh tệp scheduler với bản xuất tay. Không dùng DB làm việc cho bài kiểm thử này.

## Ma trận kiểm thử

P1 tạo script ở gốc cho lint, typecheck, test, build, test:e2e. Trước đó các lệnh pnpm là mục tiêu, không báo đã chạy. Dùng dữ liệu tổng hợp, đồng hồ cố định, database riêng và adapter giả mặc định. Ghi phiên bản công cụ, lệnh, mã thoát và bằng chứng đã che thông tin riêng.

| ID | Thử nghiệm | Kết quả mong đợi |
|---|---|---|
| T01 | Khởi tạo từ checkout sạch, khởi động lại Compose | Web, API, worker sẵn sàng, dữ liệu giữ nguyên |
| T02 | Thành viên B đọc ID kênh A và gọi worker chứa ID đó | Không rò dữ liệu hoặc phát tác vụ |
| T03 | Tạo kế hoạch 30 ngày × 3 đích, gọi lại cùng khóa | 30 nội dung, 90 đích, không trùng |
| T04 | Free Only hết quota, có sẵn khóa trả phí | 0 yêu cầu trả phí, trạng thái chờ rõ ràng |
| T05 | 6 cảnh, mỗi cảnh 10 giây, lỗi cảnh 5 | Chỉ chạy lại cảnh 5 và bước phụ thuộc. ffprobe xác nhận 9:16, 60 giây sai số tối đa một khung hình |
| T06 | Duyệt rồi sửa cảnh | Phiên bản cũ bị chặn gửi, bản mới chờ duyệt |
| T07 | 27/30 đích thành công, 2 lỗi tạm thời chắc chắn chưa gửi, 1 timeout chưa rõ | Giữ 27 kết quả, chỉ thử lại 2, đối soát 1 |
| T08 | Tắt worker sau checkpoint, bật lại và dừng khẩn cấp | Không tạo đầu ra trùng, không có lần gửi mới sau khi dừng |
| T09 | 2 tác vụ tranh phần ngân sách cuối cùng | Chỉ một giữ được hạn mức, hoàn và ghi nhận đúng một lần |
| T10 | Duyệt, lập lịch, xem kết quả trên 3 kích thước | Điều hướng được bằng bàn phím, không tràn ngang trang |
| T11 | Tắt adapter NextAI | Luồng độc lập vẫn chạy |
| T12 | Đối soát một đích nền tảng đã được phép | Có ID ngoài và trạng thái xác minh. Thiếu quyền ghi BLOCKED, không thay bằng mock |

Chạy kiểm thử mục tiêu sau từng thay đổi. Cuối giai đoạn chạy toàn bộ kiểm tra đã có liên quan, nêu rõ test chưa chạy và lý do. Không chấm đạt tích hợp thật chỉ dựa vào kết quả CI giả lập.

## Phân cảnh

Chạy `node --env-file=.local/video-e2e/.env tests/integration/ai-browser.mjs --board` trên stack test với Chrome, Playwright và DB `ns_video_test`. Thêm `--example` để thử mẫu biên soạn. Kiểm tra khóa, lưu cạnh tranh, ảnh gốc, crop, khôi phục và chuyển nháp. Đánh giá chất lượng hình và nhịp kể riêng.
