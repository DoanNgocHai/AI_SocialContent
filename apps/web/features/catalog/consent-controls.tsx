import { ConsentOutcome, SimulatedConnection } from "@ns/contracts";
import { useState } from "react";
import { request } from "../../lib/api";
import { message } from "./catalog-model";

const labels = { success: "Cấp quyền", expired: "Hết hạn", denied: "Từ chối" };
export function ConsentControls({
	connection,
	apiBase,
	route,
	canWrite,
	saved,
}: {
	connection: SimulatedConnection;
	apiBase: string;
	route: string;
	canWrite: boolean;
	saved: (value: SimulatedConnection) => void;
}) {
	const [busy, setBusy] = useState(false);
	const [error, setError] = useState("");
	async function simulate(outcome: ConsentOutcome) {
		setBusy(true);
		setError("");
		try {
			const body = await request(
				apiBase,
				`${route}/${encodeURIComponent(connection.id)}/simulate-consent`,
				{
					method: "POST",
					headers: {
						"Content-Type": "application/json",
						"X-NextSocial": "1",
						"Idempotency-Key": crypto.randomUUID(),
					},
					body: JSON.stringify({ outcome }),
				},
			);
			saved(SimulatedConnection.parse(body));
		} catch (cause) {
			setError(message(cause));
		} finally {
			setBusy(false);
		}
	}
	return (
		<div>
			<p>Quyền mô phỏng · {connection.scopes.join(", ") || "Chưa cấp quyền"}</p>
			{canWrite && (
				<details>
					<summary>Mô phỏng cấp quyền</summary>
					<p>
						Chọn kết quả để kiểm tra quyền của kênh liên kết. Chọn Cấp quyền để
						kết nối lại.
					</p>
					{ConsentOutcome.options.map((outcome) => (
						<button
							key={outcome}
							type="button"
							disabled={busy}
							onClick={() => simulate(outcome)}
						>
							{labels[outcome]}
						</button>
					))}
				</details>
			)}
			{error && <p role="alert">{error}</p>}
		</div>
	);
}
