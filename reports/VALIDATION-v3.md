# Kiểm tra gói đặc tả v3

| Hạng mục | Kết quả |
|---|---|
| scripts/check_pack.py | Đạt kiểm tra liên kết, JSON, tham chiếu cục bộ, DAG 80 ticket và 11 Skill |
| Prisma CLI 6.19.0 | Bản cũ lỗi P1012 do quan hệ Membership trùng. Bản sửa qua validate và sinh DDL từ schema rỗng |
| PGlite 0.6.4 | Đạt tạo DB tạm, 30 nội dung × 3 đích, một chuyển trạng thái hợp lệ. DB từ chối sai revision, thiếu revision khi lên lịch, sai workspace, trùng slot và vượt giới hạn ngân sách |
| openapi-spec-validator 0.9.0 | Đạt OpenAPI 3.1, 47 path, 61 operation. Chưa thử HTTP server |
| jsonschema 4.26.0 | Đạt fixture campaign, workflow, skill. Năm graph sai bị từ chối do trùng node, sai cổng, bật live, thiếu cạnh hoặc có vòng |
| Compose | YAML qua JSON Schema [Compose Specification](https://raw.githubusercontent.com/compose-spec/compose-spec/master/schema/compose-spec.json). Không có Docker trong môi trường, chưa chạy container |
| API bên ngoài | Chỉ rà soát tài liệu. Không đăng, không cấp token, không phát sinh tác vụ AI trả phí |

## Tái hiện từ thư mục gốc trên môi trường thử riêng

Dùng Python 3.11+, Node tương thích Prisma 6 và pnpm hoặc npm. Cài công cụ tạm ở bản sao kiểm tra để tránh thay đổi lockfile của team. DATABASE_URL dưới đây là giá trị mẫu chỉ dùng để kiểm schema và sinh diff ngoại tuyến.

```bash
python3 scripts/check_pack.py
python3 scripts/team_status.py
python3 -m venv .venv
. .venv/bin/activate
python -m pip install openapi-spec-validator==0.9.0 jsonschema==4.26.0
python scripts/check_contracts.py
npm install --no-save --package-lock=false prisma@6.19.0 @electric-sql/pglite@0.6.4
export DATABASE_URL=postgresql://localhost/ns
npx prisma validate --schema specs/schema.prisma
npx prisma migrate diff --from-empty --to-schema-datamodel specs/schema.prisma --script > /tmp/ns-schema.sql
diff -u specs/bootstrap.sql /tmp/ns-schema.sql
node scripts/db-smoke.mjs
```

Không coi các phép thử này là kết quả của P1–P8. Chưa kiểm khóa đồng thời, thời gian hết lease, quyền người dùng ở API, xử lý video thật, rollback trên dữ liệu cũ hoặc khả năng vận hành production. Cần bổ sung kiểm thử điều kiện cho từng giai đoạn.
