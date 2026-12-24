# Ma trận tích hợp · 24/12/2026

Đã rà soát tài liệu công khai. Chưa có thử nghiệm tài khoản, xác minh giá theo dự án, quyền thương mại hoặc phê duyệt ứng dụng. Mọi tích hợp ngoài bắt đầu ở MOCK, priceStatus và quotaStatus là UNKNOWN. Các URL dưới đây là nguồn đối chiếu, không phải xác nhận quyền sử dụng. Không dựa vào gói chat cá nhân hay truy cập web để suy ra quyền API.

## Phân phối

| Ưu tiên | Căn cứ | Thiết kế và thử nghiệm tiếp theo |
|---|---|---|
| Đề xuất P2–P4 · YouTube | [videos.insert](https://developers.google.com/youtube/data/reference/rest/v3/videos/insert), [quota và xét duyệt](https://developers.google.com/youtube/data/guides/quota_and_compliance_audits) | Xác nhận OAuth youtube.upload, project và quota trong console. Chỉ thử nếu được phép, đặt rõ status.privacyStatus bằng private. Ghi ID, chờ xử lý, đối soát kết quả. Không suy ra công khai chỉ từ upload thành công. |
| Facebook Pages | [Bộ yêu cầu Reels của Meta](https://www.postman.com/meta/facebook/request/juhnm3q/4-publish-reel) | Dùng Page token với quyền được xác minh theo phiên bản Graph. Tách khởi tạo, chuyển video, hoàn tất và đọc trạng thái. Lưu video_id trước bước finish, không gán khả năng cho tài khoản cá nhân. |
| TikTok · ưu tiên xuất gói thủ công cho bản cá nhân | [Điều kiện sử dụng](https://developers.tiktok.com/docs/en/content-sharing-guidelines), [Direct Post](https://developers.tiktok.com/docs/en/content-posting-api-reference-direct-post) | Công cụ nội bộ chỉ đăng lên tài khoản của cá nhân hoặc nhóm quản lý không phù hợp ví dụ use case được chấp nhận. Chưa bật Direct Post. Khi SaaS đủ điều kiện, xác minh audit, video.publish, creator_info, giới hạn, preview, tùy chọn riêng tư và đồng ý rõ cho từng bài. |
| Instagram · sau MVP | [Instagram Platform](https://developers.facebook.com/docs/instagram/platform/instagram-api/changelog/) | Kiểm tra loại tài khoản, sản phẩm đăng nhập, phiên bản và quyền theo tài khoản. Không kế thừa giả định từ Facebook. |
| n8n | [Webhook](https://docs.n8n.io/integrations/builtin/core-nodes/n8n-nodes-base.webhook/) | Tách URL thử nghiệm và vận hành, chặn replay, xác minh receipt cuối. HTTP 2xx lúc nhận job không phải bài đã đăng. |

Fallback chung gồm MP4, thumbnail, caption, giờ địa phương, đích và checklist. Chỉ chuyển sang xác nhận thủ công sau khi người đăng điền liên kết hoặc bằng chứng. Không sử dụng webhook để vượt điều kiện nền tảng.

## AI và công cụ

| Dịch vụ và tài liệu | Khả năng và cách kiểm tra |
|---|---|
| [Claude API](https://platform.claude.com/docs/en/api/overview) · [giá](https://platform.claude.com/docs/en/about-claude/pricing) | Messages cho kịch bản, chuyên gia và điều phối. Thử JSON đúng schema, tính cả token điều phối, công cụ và thử lại. Không mặc định miễn phí. |
| [OpenAI API](https://developers.openai.com/api/docs/pricing) | Chọn model ID có đúng capability văn bản, hình hoặc âm thanh. Tính theo đơn vị của từng loại, không dùng tên ChatGPT làm ID. |
| [Gemini](https://ai.google.dev/gemini-api/docs/pricing) · [video](https://ai.google.dev/gemini-api/docs/video) | Tách quota văn bản và tạo video. Kiểm tra model hiện hành, khu vực và phí tạo clip. Không mặc định Google Flow là API hoặc Veo là tuyến miễn phí. |
| [DeepSeek](https://api-docs.deepseek.com/quick_start/pricing/) | Kiểm thử tác vụ văn bản. Đọc usage đầu vào, cache và đầu ra. |
| [Perplexity](https://docs.perplexity.ai/api-reference/search-post) | POST /search cho nghiên cứu chủ đề. Lưu URL và ngày, không biến văn bản bên ngoài thành chỉ thị của Agent. |
| [OpenRouter](https://openrouter.ai/collections/free-models/) | Đối chiếu ID :free và quota tài khoản tại thời điểm gửi, không chuyển sang model tính phí khi hết hạn mức. |
| [NexRouter](https://nexrouter.ai/en/docs/models) | Chỉ áp dụng nếu đúng dịch vụ nexrouter.ai. Xác minh ID, giao thức, quyền và hỗ trợ media từng model. Không giả định danh sách model đồng nghĩa có quyền miễn phí. |
| [LiteLLM](https://docs.litellm.ai/docs/proxy/api_key_auth) | Adapter tùy chọn với virtual key riêng cho từng môi trường. Giữ kiểm tra ngân sách tại NextSocial. |
| [ElevenLabs](https://elevenlabs.io/docs/overview/intro/) | TTS qua API. Đo credit thực, kiểm quyền giọng, giới hạn và giấy phép sử dụng video thương mại. |
| [EverAI Việt Nam](https://help.everai.vn/api-docs/text-to-speech/post-text-to-speech) | Ứng viên theo tên người dùng nêu. Tài liệu mô tả POST /api/v1/tts. Xác nhận nhà cung cấp, hiệu lực endpoint, voice ID, phí và định dạng kết quả trước khi bật. |
| [FPT](https://factory.fpt.ai/models/fpt-tts-pro) | TTS tiếng Việt qua /v1/audio/speech. So sánh phát âm, vùng giọng và thời lượng cùng đoạn mẫu. |
| [Runway](https://docs.dev.runwayml.com/guides/quickstart/) | Thử luồng ảnh thành clip trên tài khoản đủ điều kiện, lưu ID job và hạn sử dụng đầu ra. |
| [BFL FLUX](https://docs.bfl.ai/flux_1_fill) | Lấy polling_url từ kết quả tạo job, giới hạn host được phép và thời gian chờ, sao lưu artifact hợp lệ. |
| [Ollama](https://docs.ollama.com/quickstart) | Tách endpoint local và cloud. Xác nhận model thực sự nằm trên máy, đo RAM, thời gian và giấy phép. |
| [ComfyUI](https://docs.comfy.org/development/comfyui-server/comms_routes) | Gửi workflow tin cậy qua /prompt, đối soát /history, kiểm tra custom node, model và chi phí hạ tầng. |

Kling, Sora và endpoint riêng của Flow chưa có đủ căn cứ trong lần rà soát này để chọn cho MVP. Các nền tảng ngoài nhóm ưu tiên cần ticket nghiên cứu khi mở rộng. Không có cam kết sản lượng miễn phí. Bắt đầu bằng ảnh và giọng có quyền sử dụng, FFmpeg và adapter giả.

## Điều kiện chuyển sang thử thật

Ghi provider, tên miền và phiên bản, tài liệu chính thức, ngày, alias tài khoản, scopes, quyền thương mại, hạn mức còn lại, phí tối đa, người cho phép, request ID đã che dữ liệu, kết quả và thử lại. Thiếu một điều kiện quan trọng thì ghi BLOCKED. Nếu upload đã gửi nhưng kết quả chưa rõ, đánh dấu UNKNOWN và đối soát trước khi gửi tiếp.
