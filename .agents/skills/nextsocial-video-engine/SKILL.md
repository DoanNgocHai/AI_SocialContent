---
name: nextsocial-video-engine
description: Dùng trong NextSocial AI khi cần thiết kế nhân vật 2D, tạo bảng góc nhìn và biểu cảm, kiểm tra rig và chuyển động, dựng video, storyboard hoặc phụ đề.
---

# nextsocial-video-engine

Đọc [tài liệu liên quan](../../../docs/PRD.md) và [quy tắc dự án](../../../AGENTS.md). Xác định ID việc trong danh mục TASKS.md của vai trò.

1. Lập manifest cảnh theo mili giây và xác minh nguồn tài nguyên.
2. Triển khai thay đổi nhỏ nhất đáp ứng tiêu chí của việc đang làm. Dùng dữ liệu thử cô lập.
3. Chạy FFmpeg với mảng đối số, kiểm tra ffprobe, sửa một cảnh và so sánh hash.
4. Cập nhật PROGRESS.md và HANDOFF.md của vai trò hiện tại trong team/ với lệnh, kết quả và rủi ro chưa kiểm tra.

## Thiết kế hoặc sửa nhân vật 2D

Với ảnh, bảng mẫu hoặc vòng thử chuyển động, dùng quy trình này riêng. Quy tắc sáu cảnh chỉ áp dụng cho kịch bản Studio.

1. Xác định đang tạo mới hay sửa nhân vật đã duyệt. Ghi nhận hình dáng, tỷ lệ, cấu tạo cơ thể, màu, dấu hiệu riêng, trang phục, bên đeo phụ kiện theo cơ thể và các điểm được phép đổi. Với nhân vật mới, bỏ đặc điểm của mẫu trước. Khi sửa, dùng ảnh gốc đã chọn, giữ các chi tiết ngoài yêu cầu.
2. Dùng [mẫu chung của Studio](../../../apps/web/features/studio/sequence/character-skill.ts). Ảnh dọc 9:16, toàn thân góc 3/4, nền đơn giản, khoảng trống quanh dáng, điểm tựa tự nhiên, chi tách rõ, mặt thoáng, mắt cùng hướng. Chỉ yêu cầu bộ phận phù hợp với mô tả. Các phương án thay sắc thái, giữ cấu tạo. Tôn trọng giới hạn prompt, quyền gửi ảnh và FREE_ONLY. Không tự tạo thêm lượt.
3. Duyệt ảnh gốc trước khi tạo bảng 2 cột × 3 hàng. Đối chiếu chính diện, 3/4, nghiêng và ba biểu cảm với ảnh gốc. So chiều cao, trục mắt, hướng nhìn, miệng, chi thừa hoặc dính, phụ kiện bị đảo bên, mép bị cắt. Nếu sai, ghi rõ ô và lỗi, giữ bản đã duyệt, sửa đúng bước gây lỗi.
4. Với chuyển động, chọn bộ khớp theo cấu tạo. Với bảng đã duyệt có ô đầu chính diện, nền trơn, cổ rõ và hai tay tách thân, thử [tách lớp tại máy](../../../apps/web/features/studio/sequence/front-model.ts). Đối chiếu tám khớp thân và hai tâm mắt, kiểm tra mép cắt ở tư thế gốc, nghiêng và giơ tay trước khi lưu. Giữ bộ vẽ riêng cho mẫu có lớp đã hiệu chỉnh. [Bộ chuyển động hai chân](../../../apps/web/features/studio/sequence/biped-motion.ts) dùng tám khớp và đuôi tùy chọn. Đặt lại điểm xoay, tỷ lệ dịch chuyển và lớp vẽ theo từng mẫu. Không gán hình, tọa độ hay mã duyệt của nhân vật khác. Với cấu tạo khác, giữ ảnh và bảng đã duyệt đến khi có bộ khớp phù hợp.
5. Kiểm tra ở tư thế nghỉ, lấy đà, biên độ lớn nhất, thu về và nối vòng. Với động tác chào, ánh mắt dẫn trước, vai dẫn khuỷu rồi cổ tay, cánh tay liền nét. Mí che đồng tử khi chớp mắt. Giữ chân trụ khi thân chuyển trọng tâm. Phụ kiện mềm theo sau chuyển động chính. Tránh quay cả người như tấm bìa.
6. Chạy pnpm test:tep khi sửa mẫu hoặc rig. Kiểm tra cả video ở tốc độ thật và từng khung. Ghi riêng kết quả tự động, hình ảnh đã xem và phần chờ người dùng duyệt. Bổ sung trường hợp hồi quy cho lỗi mới vào [kiểm thử nhân vật](../../../tests/backend/character-skill.test.mjs), [kiểm thử hai nhân vật](../../../tests/integration/biped.mjs) hoặc [kiểm thử Canvas](../../../tests/integration/muop-rig.mjs).

## Viết kịch bản và thiết kế cảnh cho Studio

- Chọn cấu trúc theo chủ đề và đối tượng. Ví dụ, bắt đầu bằng kết quả rồi kể lại quy trình, đặt giả thuyết rồi kiểm chứng, hoặc theo chân nhân vật giải quyết vấn đề. Giữ chính xác dữ kiện gốc, danh từ riêng và thứ tự khi người dùng đã chỉ định.
- Lập sáu cảnh có vai trò khác nhau, mỗi cảnh 10 giây. Lời đọc, hình và chuyển động cùng mô tả một ý. Phần kết phải trả lời được điều phần mở đầu gợi ra. Tránh sáu câu hỏi liên tiếp hoặc một hình được diễn đạt lại nhiều lần.
- Xác định yếu tố cần giữ giữa các cảnh như nhân vật, trang phục, đạo cụ và bối cảnh. Đổi điểm nhìn, khoảng cách, hành động, lớp không gian và điểm sáng theo mạch kể. Dùng phong cách phù hợp, ví dụ tài liệu cho quy trình thực tế, bí ẩn cho giả thuyết hoặc minh họa cho khái niệm trừu tượng.
- Với ảnh Flow, kết hợp chủ thể, hành động, môi trường, bố cục, ánh sáng và chất liệu. Giữ vùng phụ đề và khung dọc 9:16. Mô tả ngắn của Studio giới hạn 135 ký tự. Chi tiết bổ sung lưu theo cảnh trong flow.details. Với clip, chọn chuyển động hợp vật lý có điểm bắt đầu, diễn tiến và kết thúc. Giữ lời nhắc đã sửa bằng tay.
- Kiểm thử cảnh chưa có ảnh → nhận ảnh → xác nhận áp dụng → dùng làm khung đầu, cùng trường hợp đổi cảnh và đổi prompt trong lúc chờ. Không tự xác nhận Generate hoặc sử dụng credit. Đánh giá kết quả thật riêng với thử nghiệm tiện ích.

## Đầu ra

Manifest, thông số đầu ra và test T05, T06. Nếu thiếu điều kiện chạy, ghi rõ phần bị chặn.
