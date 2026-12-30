# Đánh giá gflow-cli 0.124.0 · 28/12/2026

## 29/12/2026 · G03–G06 · Google Flow local

Chỉ dùng trên máy cá nhân tin cậy. Dịch vụ Python nhận cookie NextSocial qua HTTPS localhost, đọc lại quyền xem kế hoạch trước khi chạy và trước khi trả file. Mọi người dùng có phiên hợp lệ và quyền trên kế hoạch tại máy này đều có thể dùng chung tài khoản Flow của máy. Xác nhận video nằm ở giao diện. Không mở cổng ra mạng hoặc dùng trên máy nhiều người.

Profile, khóa TLS sao chép và file trong jobs nằm trong thư mục riêng của người vận hành. Không tự xóa file. Khóa trùng theo UUID, thao tác mới có thể tạo UUID mới. Phụ thuộc DOM Google và API nội bộ của CLI. Phải kiểm tra lại chặn giá khi đổi phiên bản.

G03 đã tạo và tải sáu ảnh cà phê bằng Nano Banana 3, mỗi lần x1 với báo giá 0 credit, PNG 756 × 1344. G04 đã dùng ảnh 4 tạo đúng một video Veo 3.1 Lite, báo giá 10 trong giới hạn 50 credit được duyệt một lần. MP4 H.264/AAC 720 × 1280, 8 giây. Không đối soát số dư. File local trong `.local/g03-2912/coffee.zip`.

G05 đã cập nhật web local. Trong Video Studio mở Ảnh và Flow, kiểm tra nhãn Google Flow · gflow-cli. G06 đã bỏ yêu cầu cài extension khi dịch vụ sẵn sàng. Vẫn giữ tiện ích dự phòng. Không chạy nền hoàn toàn, Chrome có thể hiện cửa sổ.

Đã kiểm tra riêng CLI thật và Studio bằng Playwright với phản hồi giả lập trả lại sáu PNG và MP4 thật. Chrome truy cập dịch vụ HTTPS được, yêu cầu thiếu phiên nhận 403. Chưa chạy xuyên suốt từ Studio đăng nhập đến Google thật. Lần tiếp theo kiểm chứng một cảnh 0 credit qua Studio khi được phép. Không dùng lại ngân sách G04. Chưa gỡ tiện ích hoặc triển khai production.

## 28/12 ? Th? t?o ?nh th?t b?ng gflow-cli

Th? th?t ??ng m?t ?nh b?ng gflow-cli 0.124.0 tr?n Windows, Chrome hi?n th?, ui_automation, h? s? Google ri?ng trong LocalAppData. ?? th?m ki?m tra gi? ngay tr??c b??c g?i trong tr?nh ch?y th? ri?ng do MAX_CREDITS l? tr?n video. Ch? cho ph?p x1 v? b?o gi? 0, ch?n l?n g?i th? hai. T?i kho?n ?? ??ng nh?p ? h? s? th?, kh?ng ??a phi?n v?o repository. Kh?ng d?ng venv c? trong workspace.

Y?u c?u Nano Banana 3 ?p 2K d?ng tr??c khi g?i v? kh?ng t?m th?y b? ch?n ?? ph?n gi?i. B? t?y ch?n ??, CLI t? g?i, ch? v? t?i PNG 756 ? 1344, ??ng 9:16. B?n sao .local/flow-trial/gflow-nano3-one.png c? SHA-256 kh?p v? ?? xem tr?c ti?p. C? d?u sao ? g?c d??i. Kh?ng ki?m to?n s? d? sau l??t th?.

Ngo?i tuy?n ch?y python infra/flow-trial/verify_six.py tr?n Docker nextsocial-flow:trial, c?n 6 fixture .local/flow-trial/scene-01.png ??n scene-06.png. ??t 6 kh?a ?nh ?a d?ng, 6 kh?a video theo hash ?nh m?u v? l?i ch?a ??ng nh?p kh?ng t? th? l?i. ?? ki?m tra ri?ng kh?a video Veo Lite v?i PNG th?t. Ch?a t?o video, ch?a ch?y 6 ?nh th?t b?ng CLI, ch?a t?ch h?p Studio hay x?c nh?n ch? ?? kh?ng c?a s?. Gi? extension cho ??n khi ki?m ch?ng ?? lu?ng.

## Bản thử ngoại tuyến trong Docker

Mở `.local/flow-trial/index.html` để thử trên sáu ảnh mẫu A04. Mỗi cảnh có hai cấu hình đã kiểm tra bằng lệnh request-key của gflow-cli 0.124.0. Trang sử dụng kết quả tính trước và cho phép tải ảnh, sao chép prompt và xem MP4 trong tab. Nút mở Flow là liên kết ngoài, không tự đính kèm ảnh, prompt hay thông tin xác thực. Model, số credit và quyền tài khoản phải xem trên Google Flow. Việc tạo clip trên Google có thể sử dụng credits. Chưa thử gửi lệnh tạo video tự động.

- [Dockerfile](../infra/flow-trial/Dockerfile) dành riêng cho Linux x86_64. Bản thử dùng pip 26.3.1 và [54 gói ghim SHA-256](../infra/flow-trial/requirements.txt), bỏ Pillow, av và công cụ build không cần thiết. PyPI JSON không liệt kê cảnh báo còn hiệu lực cho 55 phiên bản tại lần kiểm tra. Kiểm tra này không đánh giá toàn bộ hệ điều hành hoặc thư viện đóng gói bên trong.
- [Chương trình dựng](../infra/flow-trial/build.mjs) chạy tại gốc repository, dùng Node 24 và Chrome tạm để kết xuất minh họa mẫu. CLI chỉ nhận sáu ảnh và prompt thử qua stdin. Không mount thư mục máy, Docker socket hoặc phiên người dùng. Container tạm chạy UID 65534, bỏ capabilities, root chỉ đọc, mạng none, tmpfs 64 MiB, giới hạn CPU, RAM và tiến trình. Phạm vi cách ly áp dụng cho lệnh chạy trong chương trình dựng, không tự áp dụng cho mọi cách khởi chạy image.
- [Kiểm tra trong container](../infra/flow-trial/check.py) xác nhận không có card mạng ngoài loopback, không kết nối được địa chỉ thử, tắt telemetry và cập nhật, đặt lịch sử redacted, giới hạn credit bằng 0, đối chiếu danh mục gói và từng mã yêu cầu với ảnh, thời lượng, tỷ lệ, độ phân giải, prompt và model. CLI không dùng phiên Google. Không khởi động MCP hoặc tạo tác vụ cloud. Mã yêu cầu chỉ nhận diện đầu vào.
- [Bài thử trình duyệt](../infra/flow-trial/test.mjs) dùng Chrome offline và tệp mẫu A04 mở rộng `.local/ai/coffee.mp4`. Dùng lệnh bên dưới tại máy phát triển đã có playwright-core trong NODE_PATH. Không cần chạy lại khi chỉ xem trang đã dựng. Lệnh dựng ghi lại tệp mẫu trong `.local/flow-trial`.

```powershell
docker build -t nextsocial-flow:trial infra/flow-trial
node infra/flow-trial/build.mjs
node infra/flow-trial/test.mjs
```

Môi trường Windows cũ giữ nguyên để đối chiếu. Chưa xử lý ACL của workspace. Không dùng nó để đăng nhập. Nếu cần thử đăng nhập trực tuyến, phải đánh giá lại điều khoản và cách ly trên tài khoản hoặc máy ảo riêng trước khi đưa phiên thật vào công cụ.

## Phát hiện trên venv Windows ban đầu

**Khuyến nghị tạm dừng trước khi đăng nhập.** Đã kiểm tra ngoại tuyến với dữ liệu giả và đối chiếu nguồn công khai. Chưa cấp quyền tài khoản, mở dịch vụ MCP, gửi tệp hay dùng credits. Không xác nhận toàn bộ hành vi thời gian chạy.

## Bằng chứng

- Windows, Python 3.12.2, môi trường riêng `.local/gflow/venv`. Theo icacls, nhóm Authenticated Users có quyền Modify trên thư mục thử, profile và Scripts/gflow.exe. Nhóm Users có quyền đọc và thực thi. Đây là quyền kế thừa tại máy kiểm thử. Tài khoản khác có quyền đó có thể sửa chương trình chạy dưới quyền người đăng nhập. Venv chỉ tách phụ thuộc. Bên trong profile thử chỉ thấy telemetry.db và update_check.json. Không xem profile Chrome cá nhân.
- So khớp SHA-256 với [PyPI](https://pypi.org/project/gflow-cli/0.124.0/) và so sánh từng byte 564 tệp trong gflow_cli với wheel tải lại, không có khác biệt hoặc tệp bổ sung ngoài cache Python. SHA-256 của wheel là `7d6c60d5fd180d401f00b2ddf0599c9cb23f2026196d2fa84d7c69f8ec2f4850`. 4.657 mục có SHA-256 trong RECORD khớp bản cài. RECORD là dữ liệu cục bộ, không bảo chứng độc lập nguồn gốc phụ thuộc.
- Đối chiếu PyPI JSON theo 59 tên và phiên bản, không gửi dữ liệu dự án hoặc phiên. Kết quả local ở `.local/gflow/audit-pypi.json`. Hai gói có cảnh báo là pip 24.0 và Pillow 13.0.0. [Cảnh báo pip](https://github.com/advisories/GHSA-qwm4-qh6w-59xr) liên quan chỉ mục cài đặt độc hại. [Cảnh báo Pillow](https://github.com/advisories/GHSA-rr9w-vmjp-9cg9) liên quan ImageMath, không thấy tham chiếu trực tiếp tới ImageMath trong mã Python gflow_cli. Pillow thuộc phần mở rộng chain đã cài. Chưa chứng minh đường gọi bị ảnh hưởng trong luồng tạo clip.
- Năm [thông báo bảo mật của dự án](https://github.com/ffroliva/gflow-cli/security/advisories) đã đối chiếu có mốc vá từ 0.75.0 đến 0.124.0. Gồm [lộ phiên ở log](https://github.com/ffroliva/gflow-cli/security/advisories/GHSA-55jr-fh48-3x3f) và [lọt token trong lỗi và tệp debug](https://github.com/ffroliva/gflow-cli/security/advisories/GHSA-7g97-pfw8-q5c4). Bản đang cài đã tới mốc vá. Không suy ra an toàn tuyệt đối.
- Mã auth/cookies.py có kiểm tra thư mục profile và đọc cookie phiên phục vụ Flow. config.py mặc định dùng direct_http kết hợp thao tác UI. Adapter bearer thử nghiệm có lưu token dạng JSON, không phải tuyến mặc định. Không bật thử nghiệm, HAR hoặc debug. Không chia sẻ bộ nhớ phiên với web hoặc worker NextSocial.
- Thử hàm prompt_fields và redact_error_detail trong data/redaction.py bằng chuỗi giả. Mặc định store giữ prompt và che được Bearer, cookie SID, chữ ký URL nhưng còn dấu thử trong x-goog-api-key và trường JSON access_token. Chế độ redacted không giữ nguyên prompt hoặc 5 dấu thử. Chỉ là phép thử mức hàm, chưa chứng minh dữ liệu đi vào log thực hoặc ra ngoài.
- Có chức năng kiểm cập nhật PyPI và [thống kê sử dụng](https://ffroliva.github.io/gflow-cli/docs/TELEMETRY/) có điều kiện. Tệp thống kê không chứng minh báo cáo đã gửi. Giới hạn credit video mặc định là None. Chưa đo lưu lượng khi đăng nhập, tạo ảnh hay tải video. Chưa xác nhận Google cho phép luồng tự động dự định theo [điều khoản Google](https://policies.google.com/terms?hl=en-US).

## Điều kiện trước khi thử tiếp

1. Dựng môi trường mới trong tài khoản Windows hoặc máy ảo riêng, chỉ người vận hành và quản trị tin cậy sửa được cả thư mục cha, chương trình, thư viện và profile. Không dùng profile cá nhân. Kiểm lại ACL trước khi chạy.
2. Dùng pip đã vá, cài tối thiểu từ nguồn tin cậy và đối chiếu lại cảnh báo. Bỏ phần mở rộng chain nếu chỉ cần thử từng clip.
3. Đặt GFLOW_CLI_HISTORY_PROMPTS=redacted, GFLOW_CLI_TELEMETRY=0, GFLOW_CLI_UPDATE_CHECK=0. Không coi đây là biện pháp cách ly. Kiểm tra luồng mạng bằng dữ liệu thử không nhạy cảm trong môi trường riêng.
4. Chỉ thử phiên Google sau khi kiểm tra điều khoản và được phép. Không tự chi credits. Ưu tiên nhập MP4 thủ công hoặc dùng API chính thức khi đủ quyền. Không thay đổi phân quyền workspace, phụ thuộc hoặc tài khoản trong đợt đánh giá này.
