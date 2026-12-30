> Historical team process. See [current project workflow](../AGENTS.md) and [handoff](../docs/project/HANDOFF.md).

# Quy trình hai Dev + AI Tech Lead
- Một Monorepo, một remote, một bộ hợp đồng. Dev1 và Dev2 dùng clone hoặc git worktree riêng. Không chia thành hai bản code ZIP khác nhau.
- Vai trò Tech Lead là một phiên Codex điều phối; một trong hai Dev hoặc chủ dự án là người duyệt có trách nhiệm. Không giả định AI có quyền merge. Không để cùng một người tự duyệt PR thay đổi contract/bảo mật; nếu không có reviewer thực thì chờ.
- Trước P1: chủ repo tạo repo/remote, nhánh main và develop, hai tài khoản Dev; bật quyền PR và CI. Không push, deploy, đăng thật, kết nối hoặc tiêu tiền nếu chưa được giao quyền.
- Baseline: Dev2 tạo root workspace trên branch riêng sau P1-C, Dev1 review/merge; Dev1 chỉ bắt đầu code web sau baseline. Trong lúc chờ, Dev1 review contract và UX; không tạo manifest đối nghịch.
- Một task / branch: feature/dev-01/P2-01-FE, feature/dev-02/P2-01-BE, chore/lead/P2-G. Pull từ develop trước khi làm. PR ghi ID, phạm vi, dependencies, migration, test, screenshot nếu UI, rollback.
- Branch protection: require CI + reviewer còn lại cho mỗi PR; nếu công cụ Git không hỗ trợ, thực hiện kiểm tra thủ công trước merge. Không force-push develop/main; squash hoặc merge theo quy ước nhóm.
- Dev2 giữ root manifests/lockfile: Dev1 gửi đề xuất dependency; Dev2 commit lockfile đã validate, Dev1 rebase. Không chạy install làm đổi lockfile ngoài phạm vi.
- Chỉ merge FE mocks khi schema đúng version và kiểm thử contract pass. Endpoint chưa thật ghi Mock, không giả success. Backend không tự sửa UI để né contract. Contract breaking phải bump version và cập nhật consumer/test migration cùng PR hoặc PR chain.
- Mỗi vai trò cập nhật riêng status.json + PROGRESS.md + HANDOFF.md. Không sửa status người khác; Tech Lead tổng hợp bằng script, viết phase report. DONE chỉ sau merge; trước đó REVIEW. Blocker ghi owner, nhu cầu, impact. Không ghi DONE chỉ vì Agent báo thành công.
- Nhịp làm việc: đầu ngày/phiên sync develop, kiểm tra task READY; giữa phiên cập nhật blocker/PR; cuối phiên ghi lệnh test và điểm tiếp tục. Review chéo trước tích hợp.
- External actions mặc định simulation + FREE_ONLY. Không lách quota bằng tài khoản/key; không gọi API giá chưa rõ; secrets server-side, không commit.

Sau merge feature PR, Owner có thể cập nhật DONE và bằng chứng merge/test bằng một PR chỉ gồm status/log riêng; merge PR này rồi task phụ thuộc mới READY trên develop. Không đánh dấu DONE trong feature PR chưa merge. Với Tech Lead gate cũng áp dụng nguyên tắc bằng chứng thực và reviewer. 
