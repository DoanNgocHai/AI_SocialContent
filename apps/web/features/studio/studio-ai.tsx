import {
	type FilmScene,
	type FlowDirection,
	filmManifest,
	type PlannerView,
	PlanView,
	StudioCatalog,
	type StudioCommand,
	StudioResult,
	type StudioTask,
	studioCandidates,
	studioInitial,
	studioModel,
} from "@ns/contracts";
import { useEffect, useRef, useState } from "react";
import { errorStatus, request } from "../../lib/api";
import { Board } from "./board/board";
import { FlowScene } from "./flow/flow-scene";
import {
	initialDirection,
	shots,
	splitVisual,
	visualText,
} from "./flow/scene-direction";
import { photo } from "./media/studio-media";

const labels = {
	script: "Kịch bản",
	caption: "Caption",
	visual: "Mô tả ảnh",
	motion: "Chuyển động",
	image: "Tạo ảnh",
	voice: "Giọng đọc",
};

const problems = {
	NEEDS_CONFIGURATION: "Kiểm tra API, quyền sử dụng và hạn mức miễn phí.",
	WAITING_QUOTA: "Đã hết lượt AI. Thử lại sau khi hạn mức được cấp lại.",
	BUSY: "Model đang xử lý yêu cầu khác. Hãy đợi rồi thử lại.",
	UNAVAILABLE: "Chưa kết nối được model API. Kiểm tra dịch vụ và thử lại.",
	INVALID_OUTPUT: "Kết quả chưa đúng định dạng. Thử lại hoặc kiểm tra chỉ dẫn.",
};
type Props = {
	onDirty: (value: boolean) => void;
	stage: number;
	advance: () => void;
	acceptFlow: (file: File, kind: "image" | "motion") => Promise<void>;
	apiBase: string;
	base: string;
	item: PlannerView["items"][number];
	scenes: FilmScene[];
	selected: number;
	locked: boolean;
	dirty: boolean;
	work: (b: boolean) => void;
	choose: (n: number) => void;
	caption: string;
	setCaption: (s: string) => void;
	replace: (s: FilmScene[]) => void;
};
export function StudioAI({
	onDirty,
	stage,
	advance,
	acceptFlow,
	apiBase,
	base,
	item,
	scenes,
	selected,
	locked,
	dirty,
	work,
	choose,
	caption,
	setCaption,
	replace,
}: Props) {
	const [topic, topicChange] = useState(item.title);
	const [prompts, setPrompts] = useState(() =>
		scenes.map((s) =>
			s.imageSource.startsWith("LCM DreamShaper v7 · ")
				? s.imageSource.slice("LCM DreamShaper v7 · ".length)
				: "",
		),
	);
	const [progress, status] = useState("");
	const [error, fail] = useState("");
	const running = useRef<AbortController | null>(null);
	useEffect(() => () => running.current?.abort(), []);
	const [catalog, setCatalog] = useState<StudioCatalog>();

	const [autoCapable, capability] = useState(false);
	const [autoImages, automate] = useState(false);
	const [batch, begin] = useState("");
	const [flowBusy, flowWorking] = useState(false);
	const [flow, direct] = useState<FlowDirection>(initialDirection);
	const [motions, setMotions] = useState<Record<number, string>>({});
	const [notice, notify] = useState("");
	const planPath = `${base}/studio-ai/plan/${item.itemId}/${item.version}`;
	const [planVersion, version] = useState(0);
	async function savePlan(clear = false) {
		if (
			clear &&
			!window.confirm(
				"Xóa cấu hình đã lưu cho bài này? Ảnh và giọng đã tạo vẫn được giữ.",
			)
		)
			return;
		work(true);
		fail("");
		notify("");
		try {
			const plan = clear
				? null
				: {
						defaults: studioInitial,
						overrides: scenes.map(() => ({})),
						motions: scenes.map((_, i) => motions[i] ?? ""),
						prompts,
						flow,
					};
			const data = PlanView.parse(
				await request(apiBase, planPath, {
					method: "POST",
					headers: { "Content-Type": "application/json", "X-NextSocial": "1" },
					body: JSON.stringify({ revision: planVersion, plan }),
				}),
			);
			version(data.revision);
			if (clear) {
				direct(initialDirection());

				setMotions({});
			}
			notify(
				clear
					? "Đã xóa cấu hình riêng của bài."
					: "Đã lưu chỉ dẫn theo bài. Hãy lưu bản dựng riêng.",
			);
		} catch (e) {
			fail(
				errorStatus(e) === 409
					? "Bài hoặc cấu hình đã thay đổi. Hãy tải lại."
					: "Không lưu được cấu hình bài.",
			);
		} finally {
			work(false);
		}
	}
	const settings = `${base}/studio-ai/models`;
	useEffect(() => {
		const ctrl = new AbortController();
		Promise.all([
			request(apiBase, settings, { signal: ctrl.signal }),
			request(apiBase, planPath, { signal: ctrl.signal }),
		])
			.then(([data, saved]) => {
				const { revision, plan } = PlanView.parse(saved);
				const config = StudioCatalog.parse(data);
				if (!ctrl.signal.aborted) {
					setCatalog(config);
					version(revision);
					if (plan) {
						setMotions({ ...plan.motions });
						setPrompts(plan.prompts);
						direct(plan.flow ?? initialDirection());
						notify("Đang dùng cấu hình đã lưu theo bài.");
					}
				}
			})
			.catch(() => {
				if (!ctrl.signal.aborted)
					fail("Không tải được cấu hình AI. Hãy tải lại Studio.");
			});
		return () => ctrl.abort();
	}, [settings, apiBase, planPath]);
	const canWrite = (task: StudioTask) =>
		!!catalog && studioCandidates(catalog, task).length > 0;
	const canImage = !!catalog && studioCandidates(catalog, "image").length > 0;
	async function resolveModel(task: StudioTask, signal?: AbortSignal) {
		const fresh = StudioCatalog.parse(
			await request(apiBase, settings, { signal }),
		);
		signal?.throwIfAborted();
		setCatalog(fresh);
		const model = studioModel(fresh, task);
		if (!model)
			throw Error(
				studioCandidates(fresh, task).length
					? "Tất cả AI phù hợp đang tạm dừng hoặc hết hạn mức. Hãy thử lại sau."
					: "Chưa có AI miễn phí phù hợp. Kiểm tra Cài đặt AI.",
			);
		return model;
	}
	const timeline = filmManifest(scenes);
	const active = scenes[selected];
	const missing = scenes.some((s) => !s.image || !s.voice);
	async function invoke(
		task: Exclude<StudioCommand["task"], "creative" | "voice">,
		text: string,
		signal: AbortSignal,
	) {
		const model = await resolveModel(task, signal);
		const external = model.includes(":");
		if (!external) throw Error("AI này chưa được phép sử dụng.");
		const consent = window.confirm(
			"Gửi nội dung sau cho " +
				model +
				" để thực hiện tác vụ " +
				labels[task] +
				"?\n\n" +
				text,
		);
		if (!consent) throw Error("Chưa gửi nội dung.");

		const reply = StudioResult.parse(
			await request(
				apiBase,
				`${base}/studio-ai`,
				{
					method: "POST",
					signal,
					headers: { "Content-Type": "application/json", "X-NextSocial": "1" },
					body: JSON.stringify({
						task,
						consent,
						model,
						text,
						runId: crypto.randomUUID(),
						itemId: item.itemId,
						version: item.version,
					}),
				},
				170000,
			),
		);
		if (reply.task === "error") throw Error(problems[reply.reason]);
		if (reply.task !== task || reply.model !== model)
			throw Error(problems.INVALID_OUTPUT);
		notify(labels[task] + " · " + reply.model);
		return reply;
	}
	async function run(
		task: Exclude<StudioCommand["task"], "creative" | "voice"> | "missing",
	) {
		if (locked || running.current) return;
		if (
			task === "script" &&
			(dirty || item.film) &&
			!window.confirm(
				"Thay sáu cảnh và caption trong bản nháp? Bản đã lưu vẫn giữ nguyên đến khi bạn lưu lại.",
			)
		)
			return;
		if (
			task === "image" &&
			active.image &&
			!window.confirm("Thay tệp hiện tại của cảnh này bằng kết quả AI?")
		)
			return;
		if (
			((task === "caption" && caption.trim()) ||
				(task === "visual" && (prompts[selected] || flow.details[selected])) ||
				(task === "motion" && motions[selected])) &&
			!window.confirm(
				task === "visual"
					? "Thay toàn bộ mô tả ảnh của cảnh này, gồm cả chi tiết Flow, bằng mô tả ngắn mới?"
					: "Thay phần văn bản này bằng kết quả AI?",
			)
		)
			return;
		const ctrl = new AbortController();
		running.current = ctrl;
		work(true);
		fail("");
		try {
			if (task === "script") {
				status("AI đang viết kịch bản và mô tả ảnh cho 6 cảnh…");
				const out = await invoke("script", topic, ctrl.signal);
				if (out.task !== "script") return;
				setMotions({});
				direct({ ...flow, details: initialDirection().details });
				setPrompts(out.script.scenes.map((s) => s.prompt));
				replace(
					out.script.scenes.map(({ subtitle }) => ({
						subtitle,
						image: "",
						voice: "",
						imageSource: "",
						voiceSource: "",
					})),
				);
				setCaption(out.script.caption);
				choose(0);
				return;
			}
			if (task === "caption" || task === "visual" || task === "motion") {
				const text =
					task === "caption"
						? scenes.map((s) => s.subtitle).join("\n")
						: task === "motion"
							? [
									active.subtitle,
									prompts[selected],
									flow.details[selected],
									shots[flow.shots[selected]].motion,
									flow.continuity,
								].join("\n")
							: [
									active.subtitle,
									"Scene " +
										(selected + 1) +
										" of 6: " +
										shots[flow.shots[selected]].frame,
									flow.continuity,
									"Current visual: " +
										visualText(prompts[selected], flow.details[selected]).slice(
											0,
											260,
										),
									"Previous line: " + (scenes[selected - 1]?.subtitle ?? ""),
									"Next line: " + (scenes[selected + 1]?.subtitle ?? ""),
								].join("\n");
				status(labels[task] + "…");
				const out = await invoke(task, text, ctrl.signal);
				if (!("text" in out)) return;
				if (task === "caption") setCaption(out.text);
				else if (task === "visual") {
					direct({
						...flow,
						details: flow.details.map((v, i) => (i === selected ? "" : v)),
					});
					setPrompts(prompts.map((s, i) => (i === selected ? out.text : s)));
				} else setMotions({ ...motions, [selected]: out.text });
				return;
			}
			const next = [...scenes];
			for (const [i, s] of next.entries()) {
				if (task !== "missing" && i !== selected) continue;
				if (task === "missing" && s.image) continue;
				choose(i);
				const text = prompts[i].trim();
				if (text.length < 3) throw Error("Thiếu mô tả ảnh cảnh " + (i + 1));
				status("Đang tạo ảnh cảnh " + (i + 1) + "/6…");
				const out = await invoke("image", text, ctrl.signal);
				if (out.task !== "image") throw Error(problems.INVALID_OUTPUT);
				const file = new Blob(
					[Uint8Array.from(atob(out.data), (c) => c.charCodeAt(0))],
					{ type: out.mime ?? "image/jpeg" },
				);
				const image = await photo(file);
				ctrl.signal.throwIfAborted();
				next[i] = {
					...s,
					image,
					motionHash: undefined,
					imageSource: (out.model + " · " + text).slice(0, 160),
				};
				replace([...next]);
			}
		} catch (e) {
			fail(
				ctrl.signal.aborted
					? "Đã dừng. Các tệp đã tạo vẫn được giữ. Model có thể cần thêm thời gian để kết thúc lượt hiện tại."
					: errorStatus(e) === 409
						? "Phiên bản đã thay đổi. Tải lại trước khi tiếp tục."
						: errorStatus(e)
							? "Kiểm tra quyền và phiên đăng nhập."
							: e instanceof Error &&
									!(e instanceof TypeError || e instanceof DOMException)
								? e.message
								: problems.UNAVAILABLE,
			);
		} finally {
			running.current = null;
			work(false);
			status("");
		}
	}
	return (
		<div className="studio-ai" hidden={stage === 2}>
			<div className="story-mode" hidden={stage !== 0}>
				{catalog && (
					<>
						{autoCapable && (
							<label className="studio-auto">
								<input
									type="checkbox"
									data-flow-opt-in="true"
									checked={autoImages}
									disabled={locked || flowBusy}
									onChange={(e) => automate(e.target.checked)}
								/>{" "}
								<span>
									<b>Tự tạo ảnh khi duyệt kịch bản</b> · Gửi mô tả các cảnh
									thiếu ảnh sang Google Flow một lần, chỉ khi giá là 0 credit.
								</span>
							</label>
						)}
						<Board
							channelId={item.channelId}
							sourceText={item.text}
							onDirty={onDirty}
							key={planPath}
							apiBase={apiBase}
							base={base}
							itemId={item.itemId}
							version={item.version}
							title={item.title}
							scenes={scenes}
							prompts={prompts}
							work={work}
							locked={locked || flowBusy}
							canWrite={canWrite}
							resolveModel={resolveModel}
							apply={(b, images, approved) => {
								const visuals = b.shots.map((s) =>
									[s.visual, s.camera].filter(Boolean).join(", "),
								);
								const parts = visuals.map(splitVisual);
								setPrompts(parts.map(([head]) => head));
								direct({
									...initialDirection(),
									style:
										b.continuity?.trim() || b.style.trim()
											? "custom"
											: "documentary",
									continuity: b.continuity || b.style,
									shots: Array(6).fill(8),
									details: parts.map(([, tail]) => tail),
								});
								setMotions(
									Object.fromEntries(b.shots.map((s, i) => [i, s.motion])),
								);
								replace(
									b.shots.map((s, i) => {
										const old = scenes[i],
											same = old.subtitle === s.narration;
										const keep =
											!images[i] &&
											same &&
											visualText(prompts[i], flow.details[i]) === visuals[i] &&
											!!prompts[i];
										return {
											subtitle: s.narration,
											voice: same ? old.voice : "",
											voiceSource: same ? old.voiceSource : "",
											image: images[i] || (keep ? old.image : ""),
											imageSource: images[i]
												? "Storyboard · " + s.chosen
												: keep
													? old.imageSource
													: "",
											motionHash: keep ? old.motionHash : undefined,
										};
									}),
								);
								choose(0);
								if (approved && autoImages && autoCapable) {
									begin(crypto.randomUUID());
									automate(false);
								}
								advance();
								notify("Đã chuyển bản nháp. Lưu chỉ dẫn để dùng lại.");
							}}
						/>
					</>
				)}
			</div>
			<div hidden={stage !== 1}>
				<FlowScene
					editVisual={(value) => {
						const [head, tail] = splitVisual(value);
						setPrompts(prompts.map((v, i) => (i === selected ? head : v)));
						direct({
							...flow,
							details: flow.details.map((v, i) => (i === selected ? tail : v)),
						});
					}}
					motionEditor={
						<fieldset disabled={locked || !catalog?.enabled}>
							<label>
								Chỉ dẫn chuyển động cảnh {selected + 1}
								<textarea
									rows={3}
									maxLength={600}
									value={motions[selected] ?? ""}
									onChange={(e) =>
										setMotions({ ...motions, [selected]: e.target.value })
									}
								/>
							</label>
							<div className="row">
								<button
									type="button"
									className="secondary"
									disabled={
										!canWrite("motion") ||
										(!active.subtitle.trim() &&
											!prompts[selected].trim() &&
											!flow.details[selected].trim())
									}
									onClick={() => run("motion")}
								>
									Viết chuyển động
								</button>
								<button
									type="button"
									className="secondary"
									disabled={!motions[selected]?.trim()}
									onClick={async () => {
										try {
											await navigator.clipboard.writeText(motions[selected]);
											notify("Đã sao chép chỉ dẫn chuyển động.");
										} catch {
											fail("Hãy chọn và sao chép văn bản trong ô chuyển động.");
										}
									}}
								>
									Sao chép cho Flow
								</button>
							</div>
						</fieldset>
					}
					plan={planPath}
					capability={capability}
					batch={batch}
					active={stage === 1}
					replace={replace}
					flowWorking={flowWorking}
					key={`${item.itemId}:${item.version}`}
					slot={selected}
					scenes={scenes}
					motions={motions}
					flow={flow}
					direct={direct}
					prompts={prompts}
					fillMotion={() =>
						setMotions(
							Object.fromEntries(
								scenes.map((_, i) => [
									i,
									motions[i]?.trim()
										? motions[i]
										: shots[flow.shots[i]].motion +
											" Preserve the original subject, proportions, lighting and background. No cuts, added text or new objects.",
								]),
							),
						)
					}
					choose={choose}
					accept={acceptFlow}
					locked={locked}
				/>
				{catalog && !catalog.enabled && (
					<p role="status">{problems.NEEDS_CONFIGURATION}</p>
				)}
				<fieldset
					className="studio-extra"
					disabled={locked || !catalog?.enabled}
				>
					<div className="row">
						<button
							className="secondary"
							type="button"
							onClick={() => savePlan()}
						>
							Lưu chỉ dẫn của bài
						</button>
						{planVersion > 0 && (
							<button
								className="secondary"
								type="button"
								onClick={() => savePlan(true)}
							>
								Xóa cấu hình bài
							</button>
						)}
					</div>
					<details>
						<summary>Viết nhanh 6 cảnh và caption</summary>
						<label>
							Chủ đề video
							<input
								value={topic}
								maxLength={500}
								onChange={(e) => topicChange(e.target.value)}
							/>
						</label>
						<div className="row">
							<button
								type="button"
								disabled={topic.trim().length < 3 || !canWrite("script")}
								onClick={() => run("script")}
							>
								Viết kịch bản 6 cảnh
							</button>
							{canImage && (
								<button
									type="button"
									className="secondary"
									disabled={
										!scenes.some((s) => !s.image) ||
										scenes.some(
											(s, i) => !s.image && prompts[i].trim().length < 3,
										)
									}
									onClick={() => run("missing")}
								>
									Tạo ảnh còn thiếu
								</button>
							)}
						</div>
						<small>
							AI tự chọn theo tác vụ và hạn mức miễn phí. Kiểm tra nội dung
							trước khi tạo tài nguyên.
						</small>
						<details
							className="studio-lines"
							open={dirty && missing && !progress}
						>
							<summary>Kiểm tra lời 6 cảnh trước khi tạo giọng</summary>
							<small>
								AI có thể viết sai dữ kiện. Sửa lời sẽ bỏ giọng Piper của riêng
								cảnh đó. Kiểm tra lại mô tả ảnh nếu đổi nội dung.
							</small>
							{scenes.map((s, i) => (
								<label key={timeline[i].startMs}>
									Lời cảnh {i + 1}
									<textarea
										rows={2}
										value={s.subtitle}
										maxLength={112}
										onFocus={() => choose(i)}
										onChange={(e) =>
											replace(
												scenes.map((old, n) =>
													n === i
														? {
																...old,
																subtitle: e.target.value.replace(
																	/\p{Cc}/gu,
																	" ",
																),
																...(old.voiceSource === "Piper vais1000 · vi_VN"
																	? { voice: "", voiceSource: "" }
																	: {}),
															}
														: old,
												),
											)
										}
									/>
								</label>
							))}
						</details>
						<label>
							Caption đăng kèm
							<textarea
								rows={2}
								maxLength={12000}
								value={caption}
								onChange={(e) => setCaption(e.target.value)}
							/>
						</label>
						<button
							className="secondary"
							type="button"
							disabled={
								!canWrite("caption") || !scenes.some((s) => s.subtitle.trim())
							}
							onClick={() => run("caption")}
						>
							Viết lại caption
						</button>
					</details>
					<details>
						<summary>Mô tả ảnh bằng AI · Cảnh {selected + 1}</summary>
						<label>
							Mô tả ảnh cảnh {selected + 1}
							<textarea
								rows={2}
								maxLength={135}
								placeholder="Phần đầu của mô tả dùng cho API ảnh"
								value={prompts[selected]}
								onChange={(e) =>
									setPrompts(
										prompts.map((s, i) =>
											i === selected ? e.target.value : s,
										),
									)
								}
							/>
						</label>
						<div className="row">
							<button
								type="button"
								className="secondary"
								disabled={!canWrite("visual") || !active.subtitle.trim()}
								onClick={() => run("visual")}
							>
								Viết lại mô tả ảnh
							</button>
							{canImage && (
								<button
									type="button"
									className="secondary"
									disabled={prompts[selected].trim().length < 3}
									onClick={() => run("image")}
								>
									Tạo ảnh cảnh {selected + 1}
								</button>
							)}
						</div>
					</details>
				</fieldset>
			</div>
			{progress && (
				<div className="row">
					<strong role="status">{progress}</strong>
					<button
						type="button"
						className="secondary"
						onClick={() => running.current?.abort()}
					>
						Dừng tạo
					</button>
				</div>
			)}
			{notice && !progress && <p role="status">{notice}</p>}
			{error && <p role="alert">{error}</p>}
		</div>
	);
}
