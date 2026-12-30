import { useCallback, useEffect, useState } from "react";

type Entry = {
	id: string;
	name: string;
	status: string;
	note: string;
	available: boolean;
	limits: { label: string; left: number; reset: number | null }[];
};
const date = (ms: number) =>
	new Date(ms).toLocaleString("vi-VN", {
		hour: "2-digit",
		minute: "2-digit",
		day: "2-digit",
		month: "2-digit",
		year: "numeric",
	});
export function CliSettings({ workspaceId }: { workspaceId: string }) {
	const [rows, setRows] = useState<Entry[]>([]);
	const [message, say] = useState("");
	const [busy, setBusy] = useState(false);
	const [checked, setChecked] = useState(0);
	const load = useCallback(
		async (login?: string, abort?: AbortSignal) => {
			setBusy(true);
			say("");
			try {
				const tep = location.origin === "http://127.0.0.1:33006";
				if (!tep && location.origin !== "https://localhost:44409")
					throw Error();
				const response = await fetch(
					(tep ? "http://127.0.0.1:44412" : "https://localhost:44411") +
						"/api/v1/cli/" +
						workspaceId,
					{
						method: "POST",
						redirect: "error",
						credentials: "include",
						cache: "no-store",
						headers: {
							"X-NextSocial": "1",
							"Content-Type": "application/json",
						},
						body: JSON.stringify(login ? { login } : {}),
						signal: AbortSignal.any([
							AbortSignal.timeout(32000),
							...(abort ? [abort] : []),
						]),
					},
				);
				if (!response.ok) {
					say(
						response.status === 401
							? "Không nhận được phiên đăng nhập. Hãy tải lại trang hoặc đăng nhập lại."
							: response.status === 403
								? "Chỉ chủ workspace đã cấu hình trên máy này được quản lý CLI."
								: response.status === 409
									? "Một lượt đăng nhập đang mở. Hoàn tất rồi kiểm tra lại."
									: "Không thể thực hiện. Hãy kiểm tra lại dịch vụ CLI.",
					);
					if (!login) setRows([]);
					return;
				}
				if (login) {
					say(
						"Đã mở trình đăng nhập trên máy chạy Studio. Hoàn tất rồi nhấn Kiểm tra lại.",
					);
					setRows([]);
					return;
				}
				const data = await response.json();
				if (!abort?.aborted) {
					setRows(data.rows);
					setChecked(data.time);
				}
			} catch {
				if (!abort?.aborted) {
					setRows([]);
					say(
						location.origin === "http://127.0.0.1:33006"
							? "Chưa kết nối CLI. Chạy scripts/start-tep-cli.ps1 trên máy Studio."
							: "Chưa kết nối CLI local. Mở Studio ở https://localhost:44409 và chạy scripts/start-cli.ps1 trên máy chủ.",
					);
				}
			} finally {
				if (!abort?.aborted) setBusy(false);
			}
		},
		[workspaceId],
	);
	useEffect(() => {
		const ctrl = new AbortController();
		void load(undefined, ctrl.signal);
		return () => ctrl.abort();
	}, [load]);
	return (
		<section className="panel cli-settings">
			<div className="row">
				<h2>Tài khoản CLI</h2>
				<button type="button" disabled={busy} onClick={() => void load()}>
					{busy ? "Đang kiểm tra…" : "Kiểm tra lại"}
				</button>
			</div>
			<p>
				Phiên đăng nhập dùng chung trên máy chạy Studio. Đổi tài khoản sẽ ảnh
				hưởng các tác vụ CLI tiếp theo.
			</p>
			{message && <p role="status">{message}</p>}
			{rows.length > 0 && (
				<small>Cập nhật lúc {date(checked)} · Giờ trên thiết bị</small>
			)}
			{rows.map((row) => (
				<article key={row.id}>
					<div className="row">
						<strong>{row.name}</strong>
						<span>{row.status}</span>
						{row.available && (
							<button
								className="secondary"
								type="button"
								disabled={busy}
								onClick={() => {
									if (
										window.confirm(
											"Mở đăng nhập " +
												row.name +
												" trên máy chạy Studio? Chỉ tiếp tục khi các tác vụ AI đã dừng.",
										)
									)
										void load(row.id);
								}}
							>
								{" "}
								{row.status.startsWith("Đã")
									? "Đổi tài khoản"
									: "Đăng nhập"}{" "}
							</button>
						)}
					</div>
					{row.limits.map((item) => (
						<label key={item.label}>
							{item.label} · Còn {item.left.toLocaleString("vi-VN")}%
							<progress max="100" value={item.left} />
							{item.reset && <small>Đặt lại lúc {date(item.reset)}</small>}
						</label>
					))}
					{row.note && <p>{row.note}</p>}
				</article>
			))}
		</section>
	);
}
