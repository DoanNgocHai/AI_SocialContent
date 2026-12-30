import { isImageModel, StudioCatalog } from "@ns/contracts";
import { useEffect, useState } from "react";
import { request } from "../../lib/api";

const tasks = {
	script: "Kịch bản",
	visual: "Prompt ảnh",
	motion: "Chuyển động",
	caption: "Caption",
	image: "Tạo ảnh",
};
export function ModelSettings({
	apiBase,
	path,
}: {
	apiBase: string;
	path: string;
}) {
	const [config, set] = useState<StudioCatalog>();
	const [note, say] = useState("");
	const [busy, lock] = useState(false);
	useEffect(() => {
		const ctrl = new AbortController();
		request(apiBase, path, { signal: ctrl.signal })
			.then((raw) => set(StudioCatalog.parse(raw)))
			.catch(() => {
				if (!ctrl.signal.aborted) say("Không tải được model.");
			});
		return () => ctrl.abort();
	}, [apiBase, path]);
	async function save() {
		if (!config) return;
		lock(true);
		try {
			const { defaults, disabled, version } = config;
			const data = await request(apiBase, path, {
				method: "POST",
				headers: { "Content-Type": "application/json", "X-NextSocial": "1" },
				body: JSON.stringify({ defaults, disabled, version }),
			});
			set(StudioCatalog.parse(data));
			say("Đã lưu mặc định workspace.");
		} catch {
			say("Kiểm tra các model bị khóa hoặc tải lại cấu hình mới nhất.");
		} finally {
			lock(false);
		}
	}
	return (
		<section className="panel speech-config">
			<h2>Model theo tác vụ</h2>
			<p>
				Áp dụng cho cả workspace. Studio dùng cấu hình này khi tạo nội dung.
			</p>
			{config &&
				(config.cloud.length ? (
					<fieldset disabled={busy || !config.canEdit || !config.enabled}>
						<div className="provider-grid">
							{(Object.keys(tasks) as (keyof typeof tasks)[]).map((task) => {
								const available = config.cloud.filter(
									(m) =>
										isImageModel(m) === (task === "image") &&
										!config.disabled?.includes(m),
								);
								const value = config.defaults[task];
								return (
									<label key={task}>
										{tasks[task]}
										<select
											value={value}
											onChange={(e) => {
												say("");
												set({
													...config,
													defaults: {
														...config.defaults,
														[task]: e.target.value,
													},
												});
											}}
										>
											<option value="manual">
												{task === "image" ? "Thủ công" : "Tự động"}
											</option>
											{value !== "manual" && !available.includes(value) && (
												<option disabled value={value}>
													{value} · Đã khóa
												</option>
											)}
											{available.map((id) => (
												<option key={id}>{id}</option>
											))}
										</select>
									</label>
								);
							})}
						</div>
						<details>
							<summary>Cho phép sử dụng model</summary>
							{config.cloud.map((m) => (
								<label key={m} className="row">
									<input
										type="checkbox"
										checked={!config.disabled?.includes(m)}
										disabled={Object.values(config.defaults).includes(m)}
										onChange={(e) => {
											say("");
											set({
												...config,
												disabled: e.target.checked
													? (config.disabled ?? []).filter((id) => id !== m)
													: [...(config.disabled ?? []), m],
											});
										}}
									/>
									{m}
								</label>
							))}
						</details>
						<button type="button" onClick={save}>
							Lưu model mặc định
						</button>
					</fieldset>
				) : (
					<p>Chưa có model được mở theo FREE_ONLY. Kiểm tra Kết nối API.</p>
				))}
			<p role="status">{note}</p>
		</section>
	);
}
