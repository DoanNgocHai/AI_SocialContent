# Skill trong sản phẩm

Xem [quy trình phản biện kịch bản và phân cảnh](project/EDITORIAL_WORKFLOW.md) đang ở giai đoạn thiết kế và kiểm thử ngoại tuyến.


## Skill theo chủ đề · P0 cho luồng viết từ ý tưởng

Xem [thiết kế lựa chọn, đánh giá và quay lui](project/SKILL_EVOLUTION.md). Đã tích hợp cho lệnh creative ở chế độ topic. Bảy mẫu có production.packId phiên bản 1. API dùng topicRoute từ contracts để ghép chỉ dẫn theo chủ đề, cách kể, hook và phân cảnh. Studio lưu sequence.route cùng bản phân cảnh. Mẫu Kiến thức giữ cấu trúc bốn phần khi sửa lời. Dữ liệu cũ thiếu mã dùng quy tắc cũ. Không đổi mặc định kênh hoặc chạy AI thật.

Đã kiểm tra trên Chrome headless, API và PostgreSQL ns_video_test với Docker image thử riêng. Đạt --skills, --skills-knowledge, --studio-v3 và --sequence của tests/integration/ai-browser.mjs. Mẫu sửa giữ ghim v1 qua v2 và nhân bản. Sau bỏ ghim, dự án giữ bản chụp v1. Tạo từ chủ đề với phản hồi AI giả lập, lưu bản phân cảnh thứ hai và mở lại đủ 4 phần, 8 cảnh, 18 khung. Kiểm tra quyền, xung đột và mã phiên bản lạ. Đã thêm --skills-knowledge vào test:studio. Chưa chạy toàn bộ test:studio hoặc cập nhật stack đang sử dụng.

Tiếp theo lưu thông tin từng lượt phía máy chủ trước khi xây vòng phản hồi. Chưa có tự nâng phiên bản.

## 29/12/2026 · Kiến thức theo chủ đề

Mẫu Kiến thức cũ dùng phản ví dụ và bàn thí nghiệm cho mọi đề tài. Mẫu mới bắt đầu tại nơi hiện tượng xảy ra. Với câu hỏi vì sao, nối từng nguyên nhân với hệ quả quan sát được. Với định nghĩa, chỉ rõ điều kiện phân biệt. Với lịch sử, nối bối cảnh, bước ngoặt và kết quả. Chỉ đổi góc khi hình giúp người xem hiểu thêm. Tách hình minh họa khỏi tư liệu.

Trong Phân cảnh linh hoạt → Từ chủ đề, bản Kiến thức mới yêu cầu bốn phần trong một lượt. Quan sát 2–4 khung, Giải thích 4–10, Đối chiếu 2–6, Kết luận 2–4. Phản hồi được chuyển về TopicOutput 10–24 khung. Kiểm tra từng phần, câu lặp, hình trùng và câu hỏi bỏ lửng ở cuối. Đây là kiểm tra cấu trúc. Trước khi duyệt, biên tập viên cần đối chiếu dữ kiện và thử nghe mạch lời mà không nhìn hình. Bản 60 giây vẫn dùng sáu cảnh. Đã có kịch bản bảo toàn lời kể.

Luồng bốn phần dùng khi chỉ dẫn kịch bản bằng knowledgeStory. Chỉ dẫn tùy chỉnh hoặc bản cũ dùng cấu trúc chung. Phải chọn lại mẫu mới để nâng cấp dự án cũ. Không thay đổi bản đã lưu hay mẫu được ghim. Khi sửa xong, lưu rồi chọn Viết lại từ chủ đề để tạo bản nháp mới sau khi xác nhận.

Dữ liệu chủ đề cụ thể chỉ dùng trong [kiểm thử](../tests/fixtures/sky-example.json). Khi thay đổi skill, thử thêm chủ đề lịch sử, so sánh, quy trình và khái niệm. Cùng một bộ chỉ dẫn phải tự chọn mạch kể, không nhận diện tiêu đề trong giao diện.

## 29/12/2026 · Ba cách kể về hiệu ứng Mandela

Bảy bộ tích hợp. Bí ẩn trì hoãn tiết lộ bằng chứng, Kiến thức dùng phản ví dụ và câu hỏi chuyển giao, Giải thích hiện tượng tách quan sát khỏi giả thuyết có thể kiểm tra. Ví dụ vali là hư cấu. [Prasad và Bainbridge](https://pubmed.ncbi.nlm.nih.gov/36219739/) mô tả lỗi nhớ chung với một số hình ảnh. Nghiên cứu không chứng minh giả thuyết gợi ý màu vali của ví dụ.

## 29/12/2026 · Quy tắc sản xuất theo mẫu

Mỗi phiên bản có thể lưu nhân vật, bối cảnh, góc máy, chuyển động, cách viết lời kể, nhịp gợi ý và giọng ElevenLabs. Cách viết lời kể điều chỉnh văn bản kịch bản. Giọng riêng dùng cho tổng hợp lời đọc trên timeline linh hoạt. Chỉ dẫn riêng của shot và hồ sơ series ưu tiên hơn gợi ý chung. Khi tạo clip, chuyển động shot ưu tiên hơn mẫu. Nhịp 2/4/6/8 giây dùng khi chia lời, không cắt bản thu theo nhịp. Mỗi phiên bản mới cần ghim lại nếu muốn đổi mặc định.

## 29/12/2026 · Thư viện Video Skills

Trang AI → Video Skills cho phép tạo từ mẫu, nhân bản, sửa và lưu phiên bản, mở một bản cũ rồi lưu thành bản kế tiếp. Chọn kênh và Đặt làm mặc định để ghim đúng phiên bản đã lưu. Tạo bản mới không tự chuyển ghim. Bỏ mặc định để quay lại AI tự chọn. Studio chép chỉ dẫn khi mở bảng chưa có bản lưu. Với mẫu workspace, skills.source chỉ lưu mã và phiên bản để hiển thị. Chỉnh thủ công bỏ liên kết. Nội dung thư viện dùng chung cho nhóm sáng tạo trong workspace, tránh lưu bí mật.

## Bộ skill video theo ngữ cảnh · 29/12/2026

Các mẫu tích hợp ở `apps/web/features/studio/board/video-skills/`. Mỗi tệp auto, story, explain, mystery, guide hoặc product định nghĩa name, direction (hướng kể ngắn cho Đạo diễn), ideas, story và shot. Đăng ký mẫu mới trong index.ts và bổ sung kiểm thử Chrome. Ba chỉ dẫn tác vụ dài 3–800 ký tự được sao chép vào storyboard.skills. So khớp cả ba để nhận diện bộ hiện hành. Khi mẫu gốc thay đổi, nội dung đã lưu vẫn giữ nguyên và có thể hiện Tùy chỉnh. Không chạy mã do người dùng tải lên. Các tính năng nhập gói và kiểm tra checksum dưới đây thuộc thiết kế dài hạn.


Phân biệt Skill ứng dụng của người dùng và hướng dẫn phát triển trong .agents/skills. Skill ứng dụng gồm SKILL.md, schema đầu vào/ra, prompt và tham chiếu tùy chọn. Lưu phiên bản bất biến, checksum, tác giả, workspace, công cụ yêu cầu và bộ ví dụ đánh giá.

Import vào vùng chờ. Kiểm tra dung lượng, đường dẫn, tệp liên kết và loại nội dung. Không chạy lệnh kèm theo. Chỉ cho dùng công cụ đã cấp quyền trong ngữ cảnh hiện tại. Nội dung tham chiếu không được mở rộng quyền truy cập.

Ví dụ skill chia cảnh nhận topic, script và durationMs. Trả scenes có ordinal, narration, prompt, durationMs. Kiểm tra thứ tự, tổng thời gian, trường bắt buộc và giới hạn. Chỉ nạp phần tham chiếu cần dùng. Phiên bản mới chạy thử trên cùng bộ ví dụ, so sánh lỗi, chi phí và chất lượng trước khi kích hoạt. Rollback bằng đổi phiên bản cho lần chạy mới.

V2: [Skill manifest schema](../specs/schemas/skill.schema.json) và [fixture](../specs/fixtures/skill.json). Đây là Skill ứng dụng, không phải 11 coding skills của Codex.
