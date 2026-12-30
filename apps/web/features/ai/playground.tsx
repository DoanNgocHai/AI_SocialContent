"use client";
import { isImageModel, PlaygroundResponse, StudioCatalog } from "@ns/contracts";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { errorStatus, request } from "../../lib/api";
import "./playground.css";

const tasks = {
	visual: "Prompt hình ảnh",
	image: "Tạo ảnh",
	motion: "Chuyển động",
	caption: "Caption",
	script: "Kịch bản 6 cảnh",
};
type Task = keyof typeof tasks;
const errors = {
	NEEDS_CONFIGURATION: "Kiểm tra cấu hình model.",
	INVALID_OUTPUT: "Đầu ra sai định dạng. Hãy thử lại.",
	UNAVAILABLE: "Model chưa phản hồi. Thử lại sau.",
	WAITING_QUOTA: "Đã hết hạn mức.",
	BUSY: "Model đang bận.",
};
type Sample = {
	id: string;
	model: string;
	task: Task;
	prompt: string;
	answer?: ReturnType<typeof PlaygroundResponse.parse>;
	failure?: string;
};
function candidates(config: StudioCatalog, task: Task) {
	return config.enabled
		? config.cloud.filter((id) => isImageModel(id) === (task === "image"))
		: [];
}
export function Playground({
	workspaceId,
	apiBase,
}: {
	workspaceId: string;
	apiBase: string;
}) {
	const base = `workspaces/${workspaceId}/studio-ai`;
	const [catalog, setCatalog] = useState<StudioCatalog>();
	const [task, choose] = useState<Task>("visual");
	const [selected, select] = useState<string[]>([]);
	const [fallback, setFallback] = useState("");
	const [prompt, edit] = useState("");
	const [results, show] = useState<Sample[]>([]);
	const [busy, wait] = useState("");
	const [error, fail] = useState("");
	const [notice, say] = useState("");
	const control = useRef<AbortController | null>(null);
	const choices = catalog ? candidates(catalog, task) : [];
	const limit = task === "image" ? 135 : task === "script" ? 500 : 1200;
	useEffect(() => {
		const ctrl = new AbortController();
		request(apiBase, `${base}/models`, { signal: ctrl.signal })
			.then((data) => {
				const config = StudioCatalog.parse(data);
				if (!config.canEdit) {
					fail("Cần quyền Owner hoặc Admin để thử model.");
					return;
				}
				setCatalog(config);
				select(
					candidates(config, "visual").filter(
						(id) =>
							id === config.defaults.visual && !config.disabled?.includes(id),
					),
				);
			})
			.catch(() => {
				if (!ctrl.signal.aborted) fail("Không tải được danh sách model.");
			});
		return () => {
			ctrl.abort();
			control.current?.abort();
		};
	}, [base, apiBase]);
	function change(next: Task) {
		choose(next);
		setFallback("");
		fail("");
		say("");
		if (catalog)
			select(
				candidates(catalog, next).filter(
					(id) =>
						id === catalog.defaults[next] && !catalog.disabled?.includes(id),
				),
			);
	}
	async function run() {
		if (control.current || busy || !catalog) return;
		const ctrl = new AbortController();
		control.current = ctrl;
		fail("");
		say("");
		try {
			const queue = [...selected];
			for (const model of queue) {
				if (ctrl.signal.aborted) break;
				if (
					model.includes(":") &&
					!window.confirm(`Gửi nội dung này đến ${model}?\n\n${prompt}`)
				)
					continue;
				const sample: Sample = {
					model,
					id: crypto.randomUUID(),
					task,
					prompt: prompt.trim(),
				};
				wait(`Đang chạy ${model}…`);
				try {
					const reply = await request(
						apiBase,
						`${base}/playground`,
						{
							method: "POST",
							signal: ctrl.signal,
							headers: {
								"Content-Type": "application/json",
								"X-NextSocial": "1",
							},
							body: JSON.stringify({
								task,
								model,
								text: sample.prompt,
								runId: sample.id,
								consent: model.includes(":") ? true : undefined,
							}),
						},
						175000,
					);
					sample.answer = PlaygroundResponse.parse(reply);
					const output = sample.answer.output;
					if (output.task === "error") {
						sample.failure = errors[output.reason];
						if (
							output.reason === "WAITING_QUOTA" &&
							model.startsWith("gemini:") &&
							fallback &&
							choices.includes(fallback) &&
							!queue.includes(fallback) &&
							!catalog.disabled?.includes(fallback)
						) {
							queue.push(fallback);
							say(`Hết hạn mức của ${model}. Thử model dự phòng ${fallback}.`);
						}
					}
				} catch (e) {
					if (ctrl.signal.aborted) break;
					sample.failure =
						errorStatus(e) === 403
							? "Kiểm tra quyền hoặc trạng thái model."
							: "Lượt thử chưa thành công.";
				}
				show((old) => [sample, ...old].slice(0, 12));
				if (model.startsWith("gemini:") && !ctrl.signal.aborted) {
					try {
						const current = StudioCatalog.parse(
							await request(apiBase, `${base}/models`, { signal: ctrl.signal }),
						);
						setCatalog(current);
					} catch {
						if (!ctrl.signal.aborted)
							fail("Chưa cập nhật được hạn mức. Hãy tải lại trang.");
					}
				}
			}
		} finally {
			control.current = null;
			wait("");
		}
	}
	return (
		<div className="playground">
			<div className="row">
				<h1>AI Playground</h1>
				<Link href={`/workspaces/${workspaceId}/ai`}>Cài đặt AI</Link>
			</div>
			{error && <p role="alert">{error}</p>}
			{notice && <p role="status">{notice}</p>}
			{catalog ? (
				<section className="panel">
					<fieldset disabled={!!busy}>
						<label>
							Tác vụ
							<select
								value={task}
								onChange={(e) => change(e.target.value as Task)}
							>
								{(Object.keys(tasks) as Task[]).map((k) => (
									<option value={k} key={k}>
										{tasks[k]}
									</option>
								))}
							</select>
						</label>
						<label>
							Nội dung thử
							<textarea
								value={prompt}
								rows={4}
								onChange={(e) => edit(e.target.value)}
								placeholder="Ví dụ · Một chiếc thuyền thúng màu xanh trên bãi biển Mỹ Khê lúc bình minh"
							/>
						</label>
						<small>
							{prompt.length}/{limit} ký tự · Chọn tối đa 4 model · FREE_ONLY
						</small>
						{choices.map((model) => {
							const off = catalog.disabled?.includes(model);
							const q = catalog.quotas?.find((x) => x.model === model);
							return (
								<div key={model} className="model-choice">
									<label>
										<input
											type="checkbox"
											checked={selected.includes(model)}
											disabled={
												off ||
												(selected.length >= 4 && !selected.includes(model))
											}
											onChange={(e) =>
												select(
													e.target.checked
														? [...selected, model]
														: selected.filter((id) => id !== model),
												)
											}
										/>
										{model}
									</label>
									<small>
										{model === catalog.defaults[task] ? "Mặc định · " : ""}
										{q ? (
											<>
												Gemini Free Tier · {q.used}/{q.rpd} lượt hôm nay · còn
												tối đa {Math.max(0, q.rpd - q.used)}
												<br />
												{q.recent}/{q.rpm} lượt/phút · dự trù {q.reserved}/
												{q.tpm} token/phút
												{q.paused || q.recent >= q.rpm || q.used >= q.rpd
													? " · Tạm dừng"
													: ""}
											</>
										) : (
											"API"
										)}
									</small>
								</div>
							);
						})}
						{choices.some((id) => id.startsWith("gemini:")) && (
							<>
								<p>
									Chỉ tính lượt của NextSocial, đặt lại ngày lúc 0h giờ Thái
									Bình Dương. Google có thể báo hết sớm hơn. Không gửi dữ liệu
									nhạy cảm.
								</p>
								<label>
									Model dự phòng khi Gemini hết hạn mức
									<select
										value={
											!selected.includes(fallback) &&
											choices.includes(fallback) &&
											!catalog.disabled?.includes(fallback)
												? fallback
												: ""
										}
										onChange={(e) => setFallback(e.target.value)}
									>
										<option value="">Dừng khi hết hạn mức</option>
										{choices
											.filter(
												(id) =>
													!catalog.disabled?.includes(id) &&
													!selected.includes(id),
											)
											.map((id) => (
												<option key={id} value={id}>
													{id}
												</option>
											))}
									</select>
								</label>
							</>
						)}
						{!choices.length && (
							<p>
								Chưa có API miễn phí cho tác vụ này. Kiểm tra trong Nhà cung cấp
								AI.
							</p>
						)}
						<button
							type="button"
							disabled={
								!selected.length ||
								prompt.trim().length < 3 ||
								prompt.length > limit
							}
							onClick={run}
						>
							Chạy thử ({selected.length})
						</button>
					</fieldset>
					{busy && (
						<div className="row">
							<span role="status">{busy}</span>
							{control.current && (
								<button type="button" onClick={() => control.current?.abort()}>
									Dừng
								</button>
							)}
						</div>
					)}
				</section>
			) : (
				!error && <p>Đang tải model…</p>
			)}
			{results.length > 0 && (
				<>
					<h2>Kết quả gần nhất</h2>
					<small>Giữ 12 kết quả trong tab. Tải ảnh trước khi rời trang.</small>
				</>
			)}
			<div className="samples">
				{results.map((sample) => {
					const response = sample.answer;
					const out = response?.output;
					const text = out && "text" in out ? out.text : "";
					const src =
						out?.task === "image"
							? `data:${out.mime ?? "image/jpeg"};base64,${out.data}`
							: "";
					return (
						<article className="panel" key={sample.id}>
							<h3>{sample.model}</h3>
							<small>
								{tasks[sample.task]} ·{" "}
								{response &&
									`${(response.ms / 1000).toFixed(1)} giây · ${response.tokens ?? "—"} token · ${response.cost} USD`}
							</small>
							<details>
								<summary>Đầu vào</summary>
								<p>{sample.prompt}</p>
							</details>
							{sample.failure && <p role="alert">{sample.failure}</p>}
							{text && <p>{text}</p>}
							{src && (
								<>
									<div
										className="preview-art"
										role="img"
										aria-label="Ảnh vừa tạo"
										style={{ backgroundImage: `url(${src})` }}
									/>
									<a href={src} download={`nextsocial-${sample.id}`}>
										Tải ảnh
									</a>
								</>
							)}
							{out?.task === "script" && (
								<>
									<p>{out.script.caption}</p>
									<ol>
										{out.script.scenes.map((scene) => (
											<li key={scene.subtitle}>
												{scene.subtitle}
												<br />
												{scene.prompt}
											</li>
										))}
									</ol>
								</>
							)}
							<div className="row">
								{sample.task === "visual" && text && (
									<button
										type="button"
										disabled={!!busy}
										onClick={() => {
											change("image");
											edit(text);
											window.scrollTo(0, 0);
										}}
									>
										Dùng prompt tạo ảnh
									</button>
								)}
							</div>
						</article>
					);
				})}
			</div>
		</div>
	);
}
