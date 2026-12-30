> Historical team process. See [current project workflow](../AGENTS.md) and [handoff](../docs/project/HANDOFF.md).

# Checklist tích hợp từng Phase
1. Review API contract OpenAPI + schema + fixture; khóa version, không thêm endpoint ngầm. Dev1 và Dev2 dùng same example IDs, timezone, error envelope.
2. Dev1 dùng mock adapter qua cùng client interface; Dev2 mock external providers với cùng domain output. UI mock không đi vào nhánh real. Có test contract serialize/deserialize, negative case 401/403/409/422/429.
3. Sau khi merge từng luồng: checkout develop sạch, build và start Compose; chạy lint, typecheck, unit/integration, migration trên DB tạm, e2e. Đối chiếu API thực (local mock external) và fixture.
4. Tech Lead lập báo cáo reports/Px.md theo docs/PHASE_REPORT.md; liệt kê commit, lệnh, mã thoát, ID test PASS/FAIL/BLOCKED/NOT RUN, số liệu mô phỏng vs real, issues, rollback.
5. Human reviewer xác nhận G sau mọi dependency DONE. Thiếu external auth không được đánh dấu real PASS; có thể chấp nhận nội bộ simulation nếu ghi riêng waiver cho T12.
6. Phát hành main chỉ sau duyệt release và backup. Mọi thay đổi DB expand/migrate/contract; không xóa dữ liệu để sửa.
