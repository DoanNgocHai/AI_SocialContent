# Video Studio · Bàn giao hoạt hình Tép

Ngày 30/12/2026. Chủ dự án chỉ định người nhận. Các mã TEP bên dưới là việc mới, chưa gán cá nhân. Registry 80 việc trong team/tasks.json chỉ lưu lịch sử. Không cần chia lại toàn bộ dự án.

## Đang chạy được gì?

Từ dự án trống, chọn Phân cảnh linh hoạt → Hoạt hình 2D · Nhân vật khám phá → Dùng mẫu Tép có sẵn → Thử 10 cảnh 2D · Cốc nước đá → Dùng 10 clip 2D · 0 credit. Xem từng clip, duyệt cả hai trang, lưu rồi xuất MP4. Bỏ qua giọng khi chạy thử ngoại tuyến. Xem [hướng dẫn tài nguyên](../../reference/curious-character/README.md).

Đã kiểm tra local với DB thử riêng. 10 clip của ví dụ và 4 động tác dùng chung là MP4 im lặng dựng sẵn. Gợi ý dùng từ khóa, tên vai và ảnh mẫu đã duyệt. Luồng hỗn hợp mới thử bằng Flow giả lập. Chưa có tính năng sinh hành động mới từ lời kể. Video mẫu, profile Google, mô hình giọng và cấu hình Docker cá nhân trong .local không đi theo Git.

## Bảng giao việc

| Mã | Mức | Người phụ trách đề xuất | Phụ thuộc | Đầu ra và điều kiện nghiệm thu |
|---|---|---|---|---|
| TEP-01 | P0 | Người nhận tích hợp | Không | Chạy từ clone sạch. Viết script tạo riêng môi trường ns_video_test và cấu hình Compose thử, không trỏ DB người dùng hay yêu cầu sao chép .local. Chạy được --tep và --tep-mixed không khóa AI. Ghi lệnh và kết quả. |
| TEP-02 | P0 | Dev A · Logic chọn cảnh | Không | Tách danh mục, quy tắc chọn mẫu và xử lý upload trong tep-library.ts. Đặt ID ổn định, giữ đường dẫn 0–13. Kiểm tra ít nhất ba chủ đề khác nhau. Cảnh không có Tép, nhiều người hoặc đổi địa điểm không được tự chèn Tép. Không khớp thì để trống. |
| TEP-03 | P1 | Dev B · Hoạt hình | Thống nhất ID với TEP-02 | Thêm 4 chuyển động dùng chung gồm suy nghĩ, bất ngờ, so sánh, chỉ tay. Mỗi mẫu có ảnh xem trước và clip dọc H.264 720×1280 dài 3–10 giây, tối đa 15 MiB. Không chữ riêng của tập, không âm thanh. Không thay tệp cũ. |
| TEP-04 | P1 | Dev A · Giao diện | TEP-02 | Ưu tiên clip có sẵn rồi mới đề nghị Flow cho phần thiếu. Hiện số cảnh theo từng nguồn, cho đổi gợi ý trước khi chạy lô. Không tự gửi Flow. Kiểm tra 390, 820, 1440 px, hai theme. |
| TEP-05 | P1 | Người nhận tích hợp | TEP-01, TEP-03, TEP-04 | Thử dừng, tiếp tục, hai tab sửa cùng dự án, bảo toàn clip đã có, duyệt, tải lại, xuất MP4. Kiểm tra thêm một tập có giọng bằng âm thanh fixture. Kiểm tra video dọc, thời lượng, phụ đề sáng theo từ và không gửi lặp. |
| TEP-06 | P2 | Người nhận tích hợp | TEP-05 | Đề xuất dựng động từ pose và thời lượng lời thay cho clip cố định. Làm bản thử một hành động ở 3 và 7 giây, đo thời gian và tài nguyên trước khi mở rộng. |

Một người làm lần lượt TEP-01 → 02 → 03 → 04 → 05 → 06. Nếu có hai người, A nhận cả tích hợp, B làm TEP-03 trên ID mới sau khi thống nhất danh mục. B có thể dựng động tác trong khi A làm TEP-01 và TEP-02. Mỗi người tự kiểm thử phần mình. Người khác review trước khi hợp nhất.

## Ranh giới sửa file

- Dev A quản lý [tep-library.ts](../../apps/web/features/studio/sequence/tep-library.ts), [sequence-gallery.tsx](../../apps/web/features/studio/sequence/sequence-gallery.tsx) và sequence-editor.tsx. Duy trì điều kiện kiểm tra revision, ảnh mẫu và quyền duyệt.
- Dev B quản lý [library.cjs](../../reference/curious-character/library.cjs), tep.js, thư mục dew và apps/web/public/studio/tep/. Script hiện từ chối ghi đè. Khi bổ sung mẫu, thêm tùy chọn chỉ dựng ID mới hoặc xuất sang thư mục tạm. Không đưa ảnh tài khoản thật vào public.
- Một người duy nhất cập nhật [ai-browser.mjs](../../tests/integration/ai-browser.mjs), [kiểm tra tài nguyên](../../tests/backend/tep-assets.test.mjs), package.json, lockfile và tài liệu chung. Nếu đổi ID, cập nhật test theo danh mục trong cùng đợt. Chưa cần migration cho các việc trên.

## Kiểm tra sau khi nhận source

Từ thư mục gốc, dùng Node 24 và pnpm 10.34.10. Lệnh đầu tiên chạy được khi chưa cài dependencies. Kiểm tra chữ ký tệp ở đây không thay cho ffprobe và thử xuất MP4.

```powershell
node --test tests/backend/tep-assets.test.mjs
pnpm install --frozen-lockfile
pnpm generate
pnpm --filter @ns/contracts build
pnpm --filter @ns/web typecheck
node --test tests/backend/sequence.test.mjs tests/backend/shot-plan.test.mjs
```

Xem [khởi động local](../P1_LOCAL.md) và [quy tắc kiểm thử](../engineering/TESTING.md). Chỉ chạy các lệnh tiếp theo khi có Chrome, playwright-core, web, API, worker, Redis và DB thử đã migrate. File .local/video-e2e/.env phải xác định DATABASE_URL tới localhost hoặc 127.0.0.1 với database ns_video_test, APP_BASE_URL và API_BASE_URL tới dịch vụ thử trên máy. TEP-01 chịu trách nhiệm tái lập bước này. Không dùng cấu hình tài khoản thật.

```powershell
node --env-file=.local/video-e2e/.env tests/integration/ai-browser.mjs --flow-cli --tep --studio-layout
node --env-file=.local/video-e2e/.env tests/integration/ai-browser.mjs --flow-cli --tep-mixed
node --env-file=.local/video-e2e/.env tests/integration/ai-browser.mjs --flow-cli --curious
```

## Trước khi commit

Đây là workspace có nhiều thay đổi ngoài Tép. Kiểm tra từng nhóm bằng git status --short --untracked-files=all và git diff --cached --stat. Khi chọn file bằng tay, đừng bỏ sót 14 cặp JPG/MP4 ở apps/web/public/studio/tep/, tep-portrait.jpg, source web, contracts, API, worker, migrations liên quan, scripts và tests. Chỉ lấy diff của file đã được Git theo dõi sẽ thiếu source mới. Không đưa .env thật, khóa, hồ sơ trình duyệt, .local hay tệp cá nhân trong input vào commit. Sau khi commit, chạy lại bài test tài nguyên trên clone sạch.
