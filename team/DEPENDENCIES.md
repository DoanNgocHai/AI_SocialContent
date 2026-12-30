> Historical team process. See [current project workflow](../AGENTS.md) and [handoff](../docs/project/HANDOFF.md).

# Phụ thuộc và mở khóa
Nguồn duy nhất: tasks.json. C = contract, FE/BE = hai luồng, G = gate chung. Mỗi Phase có C → FE và BE chạy song song (P1 cần baseline BE đầu tiên) → G. C của Phase sau phụ thuộc G trước đó. Trong từng luồng, task tiếp theo phụ thuộc task cùng luồng trước; không yêu cầu FE chờ API hoàn chỉnh. Dev1 dùng generated examples/mock theo hợp đồng. Tech Lead review C và gate; Dev1 có thể làm research/UX review ngoài task code khi chờ.

```mermaid
flowchart LR
 A[Gate P trước] --> C[Contract P - Dev2 + review]
 C --> FE[FE 01 - 04]
 C --> BE[BE 01 - 04]
 FE --> G[Gate P]
 BE --> G
 G --> N[Contract P tiếp]
```

P1 thêm cạnh P1-01-BE → P1-01-FE. Không bắt đầu P5 khi P4 chưa qua gate trừ khi chủ dự án đổi roadmap/registry qua review. MOCK external có thể đủ gate nội bộ; không dùng nó để kết luận tích hợp thật. Nếu T12 bị chặn quyền, chỉ mở P5 sau khi người duyệt chấp nhận MVP mock và ghi rõ real integration BLOCKED. Trạng thái READY do script tính từ phụ thuộc DONE, không ghi READY thủ công.
