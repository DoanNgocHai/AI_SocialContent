# P1.3 · Hook giả định cho video kiến thức

## Nguyên tắc biên tập

Người xem cần hình dung được thế giới ban đầu và nhận ra thay đổi. Tổng quan [Counterfactual Thought của Ruth Byrne](https://www.annualreviews.org/content/journals/10.1146/annurev-psych-122414-033249) mô tả cách con người hình dung lựa chọn thay thế và suy luận về nguyên nhân. Quy ước thử nghiệm của NextSocial là mỗi lượt chỉ đổi một điều, nêu rõ điều giữ nguyên, rồi lần theo hệ quả. Đây là lựa chọn thiết kế của dự án.

[Phân tích 8.977 thử nghiệm tiêu đề](https://www.nature.com/articles/s41598-024-81575-9) cho thấy độ cụ thể có tác dụng khác nhau tùy bối cảnh. Kết quả về lượt nhấp chưa chứng minh thời lượng xem video. [YouTube hướng dẫn](https://support.google.com/youtube/answer/16559650?hl=en) vào đề sớm, giữ lời hứa của tiêu đề và ảnh đại diện. Vì vậy hãy nói rõ giả định, chỉ để ngỏ hệ quả cần khám phá.

## Năm hướng mở

| Góc | Ví dụ đề xuất | Hình đầu và việc cần giải đáp |
|---|---|---|
| Dự đoán, tâm lý | Nếu cả nhóm cùng nhớ một chi tiết, bạn có dám chắc nó từng xuất hiện? | Ba bản vẽ giống nhau úp cạnh một ảnh gốc. Đối chiếu với bản gốc và phân biệt mức đồng thuận với độ chính xác. |
| Nghịch lý, giao thông | Nếu cùng xuất phát, liệu xe chạy chậm hơn có thể về trước? | Hai mô hình xe và điểm dừng. Tách thời gian xe chạy khỏi thời gian dừng. |
| Lựa chọn, lịch sử | Giả sử bức thư đến muộn một ngày. Khi ấy, người chỉ huy còn kịp đổi lệnh nào? | Bản đồ tái dựng, thư chưa mở. Cần mốc gửi, nhận và thời hạn quyết định. Không khẳng định lịch sử chắc chắn đổi hướng. |
| Hình ảnh, đời sống | Nếu bỏ tiếng khỏi cảnh này, bạn còn nhận ra ai đang giận? | Cùng cảnh mở cửa, giữ nguyên cử chỉ và ánh sáng. Phát lại có tiếng. Tách cảm nhận người xem khỏi ý định nhân vật. |
| Ngưỡng, quy trình | Nếu chuyến đầu trễ thêm một phút, bạn còn kịp đổi tàu không? | Hai sân ga và hành trình đi bộ. Chỉ tính ngưỡng khi có lịch, giờ đóng cửa và thời gian chuyển ga. |

Đây là ý tưởng để thử, chưa phải dữ kiện đã kiểm chứng. Với giả định bất khả thi, nêu quy tắc tưởng tượng ngay từ đầu, tránh suy diễn một chuỗi kết quả như dự báo thật. Khi câu hỏi vốn cần một hướng dẫn trực tiếp, giữ cách kể thông thường.

## Hợp đồng thực hiện

- [hookBrief và HookSet](../../packages/contracts/src/hooks.ts) cung cấp chỉ dẫn, nhận 3–5 phương án. Phát hiện bằng cụm từ Việt và Anh, có thể bỏ sót cách nói khác. Mỗi phương án có góc, câu đọc, khung hình và manh mối. Các phương án cùng một câu hỏi chính, lời hứa, luận điểm và câu chốt.
- [hookRound](../../apps/api/src/modules/ai/hooks.ts) kiểm tra lại hồ sơ P1.2. Hai trường change và heldFixed phải lấy nguyên văn từ assumptions đã duyệt. Đổi một trong hai thì quay lại RESEARCH. Kiểm tra từ chỉ giả định chỉ là bước lọc. Người phản biện phải kiểm tra logic, sự đánh tráo điều kiện và tính trung thực của hình.
- Trình điều phối chỉ đưa cards đã đảo thứ tự cho người đọc thử. Ghi kỳ vọng và dự đoán trước khi đưa checkAgainst để đối chiếu. Hai bước này chưa được cưỡng chế trong giao diện. Tên người chấm phải do trình điều phối cấp. Loại lời sai, hình gây hiểu lầm hoặc câu hứa vượt căn cứ. Cần ba hướng hợp lệ để đáp ứng EditorialDraft. Mỗi tiêu chí rõ khi tắt tiếng, rõ khi chỉ nghe và chuyển tự nhiên sang manh mối có một điểm. Hòa ở đầu bảng thì REVIEW. Điểm này không dự báo giữ chân.
- evaluateHookScript kiểm tra lại dấu vân tay nghiên cứu, câu đầu, hình đầu, lời chốt, câu hỏi và luận điểm. Thay lời chốt cần duyệt lại. Không tự tạo media hoặc đăng bài.

## Thử ngoại tuyến

Chạy `pnpm preview:hooks` rồi `node --test tests/integration/hooks.test.mjs`. [Bộ bốn phương án](../../tests/fixtures/what-if-bus.json) và phiếu mẫu được viết sẵn. Phiếu ưu tiên góc hình ảnh để kiểm thử đường đi. Chưa kết nối người đọc thật, AI, CLI, database hay luồng tạo mặc định. Khi đủ quyền và dữ liệu, so sánh các bản có cùng chủ đề và cùng phần thân, kiểm tra cả điểm rơi trước lời giải và tỷ lệ xem hết theo [hướng dẫn đọc retention](https://support.google.com/youtube/answer/9314415?hl=en).
