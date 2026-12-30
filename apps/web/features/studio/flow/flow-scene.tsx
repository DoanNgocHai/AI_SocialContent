import type { FilmScene, FlowDirection } from "@ns/contracts";
import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import { photo } from "../media/studio-media";
import { checkLocal, generateLocal } from "./flow-local";
import { ImageReview } from "./image-review";
import { imageBrief, shots, styles, visualText } from "./scene-direction";

type Job = {
	kind: "image" | "video";
	id: string;
	slot: number;
	image: string;
	prompt: string;
	previous?: string;
	file?: File;
	batch?: string;
	credits?: boolean;
	local?: boolean;
	limit?: number;
	result?: string;
};
function signal(type: string, job?: Job) {
	window.postMessage(
		{
			source: "ns-flow-studio",
			type,
			id: job?.id,
			batch: job?.batch,
			credits: job?.credits,
			slot: job?.slot,
			kind: job?.kind,
			image: job?.kind === "image" ? undefined : job?.image,
			prompt: job?.prompt,
		},
		location.origin,
	);
}
export function FlowScene({
	editVisual,
	motionEditor,
	plan,
	batch,
	capability,
	active,
	replace,
	flowWorking,
	slot,
	scenes,
	motions,
	flow,
	direct,
	prompts,
	fillMotion,
	choose,
	accept,
	locked,
}: {
	editVisual: (value: string) => void;
	motionEditor: React.ReactNode;
	plan: string;
	batch: string;
	active: boolean;
	replace: (next: FilmScene[]) => void;
	capability: (v: boolean) => void;
	flowWorking: (v: boolean) => void;
	slot: number;
	scenes: FilmScene[];
	motions: Record<number, string>;
	choose: (i: number) => void;
	accept: (file: File, kind: "image" | "motion") => Promise<void>;
	flow: FlowDirection;
	direct: (value: FlowDirection) => void;
	prompts: string[];
	fillMotion: () => void;
	locked: boolean;
}) {
	const [selection, approve] = useState<string[]>([]);
	const video =
		selection.length === scenes.length &&
		scenes.every((s, i) => !!s.image && s.image === selection[i]);
	const [cli, local] = useState(false);
	const [legacy, legacyMode] = useState(false);
	const [limit, setLimit] = useState(0);
	const [ext, setExt] = useState({
		ready: false,
		images: false,
		auto: false,
		credits: false,
	});
	const useCli = cli && !legacy;
	const connected = useCli || ext.ready,
		images = useCli || ext.images,
		auto = useCli || ext.auto,
		creditCapable = !useCli && ext.credits;
	const controller = useRef<AbortController | null>(null);
	useEffect(() => {
		let live = true;
		void checkLocal().then((ok) => {
			if (live) local(ok);
		});
		return () => {
			live = false;
			controller.current?.abort();
		};
	}, []);
	useEffect(() => {
		capability(auto);
	}, [capability, auto]);
	const [job, update] = useState<Job>();
	const [notice, say] = useState("");
	const image = scenes[slot].image;
	const prompt = motions[slot]?.trim();
	const [sharedBatch, shareLines] = useState<string | null>(null);
	const withLines = sharedBatch === batch;
	const brief = (i: number) =>
		imageBrief(
			flow,
			i,
			prompts[i],
			withLines ? scenes.map((s) => s.subtitle) : undefined,
		);
	const picture = job?.kind === "image";
	const current = job && scenes[job.slot];
	const stale =
		job &&
		(current?.image !== job.image ||
			(picture ? brief(job.slot) : motions[job.slot]?.trim()) !== job.prompt ||
			current?.motionHash !== job.previous);
	useEffect(() => {
		function receive(event: MessageEvent) {
			const msg = event.data;
			if (
				event.source !== window ||
				event.origin !== location.origin ||
				msg?.source !== "ns-flow-extension"
			)
				return;
			if (msg.type === "ready") {
				setExt({
					ready: true,
					images: msg.images === true,
					auto: msg.autoImages === true,
					credits: msg.creditImages === true,
				});
				return;
			}
			if (!job || job.local || msg.id !== job.id || job.file) return;
			if (msg.type === "failed" || msg.type === "cancelled") {
				queue.current = [];
				say(
					msg.type === "cancelled"
						? "Tab Flow đã đóng. Đã dừng hàng đợi."
						: "Không mở được Flow. Kiểm tra tiện ích rồi thử lại.",
				);
				update(undefined);
			}
			if (msg.type === "opened" && !job.batch)
				say("Đã mở tab Flow. Giữ tab Studio trong lúc tạo.");
			if (msg.type === (picture ? "picture" : "clip")) {
				try {
					if (typeof msg.data !== "string" || msg.data.length > 20971520)
						throw Error();
					const bytes = Uint8Array.from(atob(msg.data), (c) => c.charCodeAt(0));
					const magic = String.fromCharCode(...bytes.slice(0, 12));
					const format = picture
						? magic.startsWith("\xff\xd8\xff")
							? "jpeg"
							: magic.startsWith("\x89PNG\r\n\x1a\n")
								? "png"
								: magic.startsWith("RIFF") && magic.slice(8) === "WEBP"
									? "webp"
									: null
						: magic.slice(4, 8) === "ftyp"
							? "mp4"
							: null;
					if (!format) throw Error();
					const file = new File(
						[bytes],
						`flow-canh-${job.slot + 1}.${format}`,
						{ type: picture ? `image/${format}` : "video/mp4" },
					);
					update({ ...job, file });
					if (job.batch) return;
					say(
						picture
							? "Đã nhận ảnh. Xem trước rồi áp dụng để dùng làm khung đầu."
							: "Đã nhận MP4. Xem lại trước khi áp dụng.",
					);
				} catch {
					queue.current = [];
					update(undefined);
					say("Tệp không hợp lệ. Chọn JPG, PNG, WebP hoặc MP4 đúng tác vụ.");
				}
			}
		}
		window.addEventListener("message", receive);
		signal("ping");
		return () => window.removeEventListener("message", receive);
	}, [job, picture]);
	// Register the matching receiver and commit the session ID before the extension can reply.
	const dispatched = useRef("");
	useEffect(() => {
		if (!job || job.file || dispatched.current === job.id || stale || !active)
			return;
		dispatched.current = job.id;
		if (!job.local) {
			signal("start", job);
			return;
		}
		const abort = new AbortController();
		controller.current = abort;
		generateLocal(plan, job, abort.signal)
			.then((file) => {
				if (abort.signal.aborted) return;
				update((old) => (old?.id === job.id ? { ...old, file } : old));
				if (!job.batch) say("Đã nhận tệp từ gflow-cli. Xem trước rồi áp dụng.");
			})
			.catch((error) => {
				if (abort.signal.aborted) return;
				queue.current = [];
				pending.current = "";
				update((old) => (old?.id === job.id ? undefined : old));
				say(
					error instanceof TypeError
						? "Không liên lạc được gflow-cli. Kiểm tra tác vụ trước khi thử lại."
						: error.message,
				);
			});
	}, [job, stale, active, plan]);
	const queue = useRef<Job[]>([]);
	const started = useRef("");
	const pending = useRef("");
	const nextImages = () =>
		scenes.flatMap((s, i) =>
			!s.image && !s.motionHash && brief(i)
				? [{ slot: i, prompt: brief(i) }]
				: [],
		);
	function begin(id: string, only = false, credits = false) {
		if (job || locked || !active || !auto) return;
		started.current = batch;
		queue.current = (only ? [{ slot, prompt: brief(slot) }] : nextImages()).map(
			(row) => ({
				...row,
				id: crypto.randomUUID(),
				batch: id,
				local: useCli,
				credits,
				kind: "image",
				image: scenes[row.slot].image,
				previous: scenes[row.slot].motionHash,
			}),
		);
		launch();
	}
	function launch() {
		const next = queue.current.shift();
		if (!next) {
			say("Đã xử lý các cảnh có mô tả. Xem lại ảnh trước khi tạo video.");
			return;
		}
		if (
			scenes[next.slot].image !== next.image ||
			scenes[next.slot].motionHash !== next.previous ||
			brief(next.slot) !== next.prompt
		) {
			queue.current = [];
			say("Cảnh đã thay đổi. Đã dừng tạo ảnh.");
			return;
		}
		choose(next.slot);
		pending.current = next.id;
		update(next);
		say(
			"Đang tạo ảnh cảnh " +
				(next.slot + 1) +
				" · Còn " +
				queue.current.length +
				" cảnh. Kiểm tra tab Flow nếu cần.",
		);
	}
	function stopBatch() {
		queue.current = [];
		if (job) {
			if (job.local) controller.current?.abort();
			else signal("cancel", job);
		}
		pending.current = "";
		update(undefined);
		say("Đã dừng nhận ảnh. Kiểm tra tác vụ đã gửi trong Flow.");
	}
	useEffect(() => {
		flowWorking(!!job?.batch);
		return () => flowWorking(false);
	}, [flowWorking, job?.batch]);
	useEffect(() => {
		if (!job?.batch || !job.file || job.result) return;
		let cancelled = false;
		photo(job.file)
			.then((result) => {
				if (!cancelled)
					update((old) => (old?.id === job.id ? { ...old, result } : old));
			})
			.catch(() => {
				if (!cancelled) {
					queue.current = [];
					update(undefined);
					say("Không đọc được ảnh Flow. Đã dừng tạo ảnh.");
				}
			});
		return () => {
			cancelled = true;
		};
	}, [job]);
	useEffect(() => {
		if (!job && batch && started.current !== batch && auto && active && !locked)
			begin(batch);
		if (job?.local && !job.batch && !job.file && (!active || stale)) {
			stopBatch();
			return;
		}
		if (!job?.batch || pending.current !== job.id) return;
		if (!active || stale) {
			stopBatch();
			return;
		}
		if (locked || !job.result || !job.file) return;
		pending.current = "";
		if (job.image || job.previous) {
			update({ ...job, batch: undefined });
			say("Ảnh mới đã về. Chọn Áp dụng để thay ảnh cũ hoặc Giữ ảnh cũ.");
			return;
		}
		const next = [...scenes];
		next[job.slot] = {
			...next[job.slot],
			image: job.result,
			imageSource: job.file.name,
		};
		replace(next);
		update(undefined);
		launch();
	});
	useEffect(() => {
		if (!job?.batch) return;
		const timer = setTimeout(() => {
			queue.current = [];
			if (job.local) controller.current?.abort();
			else signal("cancel", job);
			update(undefined);
			say("Hết thời gian chờ ảnh. Kiểm tra tab Flow.");
		}, 300000);
		return () => clearTimeout(timer);
	}, [job]);
	const [preview, setPreview] = useState("");
	useEffect(() => {
		if (!job?.file || job.batch) {
			setPreview("");
			return;
		}
		const url = URL.createObjectURL(job.file);
		setPreview(url);
		return () => URL.revokeObjectURL(url);
	}, [job?.file, job?.batch]);
	function start(kind: "image" | "video") {
		const content = kind === "image" ? brief(slot) : prompt;
		if (
			!connected ||
			!content ||
			job ||
			locked ||
			(kind === "image" ? !images : !image)
		)
			return;
		if (
			!window.confirm(
				useCli
					? "Gửi cảnh " +
							(slot + 1) +
							" tới Google Flow bằng gflow-cli? Tối đa " +
							(kind === "video" ? limit : 0) +
							" credit cho lần này.\n\n" +
							content
					: `Chuyển ${kind === "image" ? "prompt tạo ảnh" : "ảnh và prompt chuyển động"} cảnh ${slot + 1} sang Google Flow? Bạn tự kiểm tra credit và xác nhận tạo trên Flow.\n\n${content}`,
			)
		)
			return;
		const next = {
			id: crypto.randomUUID(),
			local: useCli,
			limit: kind === "video" ? limit : 0,
			slot,
			image,
			kind,
			prompt: content,
			previous: scenes[slot].motionHash,
		};
		setLimit(0);
		say(useCli ? "Đang tạo bằng gflow-cli…" : "Đang mở Google Flow…");
		update(next);
	}
	return (
		<fieldset data-flow-session={job?.id} disabled={locked}>
			<div className="flow-desk">
				<ImageReview
					scenes={scenes}
					slot={slot}
					choose={choose}
					replace={replace}
					busy={locked || !!job}
					working={picture ? job?.slot : undefined}
					video={video}
					proceed={(v) => {
						approve(v ? scenes.map((s) => s.image) : []);
						say("");
					}}
				/>
				<div className="flow-controls">
					<div className="scene-intro">
						<b>Cảnh {String(slot + 1).padStart(2, "0")}</b>{" "}
						<span>
							{slot * 10}–{slot * 10 + 10} giây
						</span>
					</div>
					{scenes[slot].subtitle && (
						<p className="scene-copy">{scenes[slot].subtitle}</p>
					)}
					{image && <small>Ảnh đã chọn · {scenes[slot].imageSource}</small>}
					{!job && cli && (
						<div className="row">
							<strong className="flow-connection">
								{useCli
									? "Google Flow · gflow-cli"
									: "Google Flow · Tiện ích Chrome"}
							</strong>
							{ext.ready && (
								<button
									type="button"
									className="secondary"
									onClick={() => {
										legacyMode(!legacy);
										setLimit(0);
									}}
								>
									{useCli ? "Dùng tiện ích dự phòng" : "Dùng gflow-cli"}
								</button>
							)}
						</div>
					)}
					{notice && <p role="status">{notice}</p>}
					{!useCli &&
						!video &&
						!job &&
						auto &&
						(nextImages().length > 0 || (image && brief(slot))) &&
						(creditCapable ? (
							<div className="row">
								{nextImages().length > 0 && (
									<button
										type="button"
										data-flow-credits={nextImages()
											.map((row) => row.slot)
											.join(",")}
										onClick={() => begin(crypto.randomUUID(), false, true)}
									>
										Tạo {nextImages().length} ảnh bằng credit Flow
									</button>
								)}
								{image && brief(slot) && (
									<button
										type="button"
										data-flow-credits={slot}
										onClick={() => begin(crypto.randomUUID(), true, true)}
									>
										Tạo lại ảnh cảnh {slot + 1} bằng credit Flow
									</button>
								)}
								<small>
									Flow có thể trừ credit theo model đang chọn. Mỗi cảnh 1 ảnh,
									tối đa 6 ảnh mỗi lượt. Không tự mua thêm. Dừng chỉ ngăn yêu
									cầu tiếp theo.
								</small>
							</div>
						) : (
							<small>
								Tải lại tiện ích NextSocial 1.7.0 và Studio để dùng credit Flow.
							</small>
						))}
					{!video && !job && auto && image && brief(slot) && (
						<button
							type="button"
							className="secondary"
							data-flow-approve="true"
							onClick={() => begin(crypto.randomUUID(), true)}
						>
							Tạo lại ảnh cảnh {slot + 1} với Flow · 0 credit
						</button>
					)}
					{auto && !job && nextImages().length > 0 && (
						<div className="row">
							<button
								data-flow-approve="true"
								type="button"
								onClick={() => begin(crypto.randomUUID())}
							>
								Gửi {nextImages().length} mô tả và tự tạo ảnh 0 credit với Flow
							</button>
							<small>
								Chỉ tạo ảnh cho cảnh trống. Bạn duyệt ảnh trước khi gửi video.
							</small>
						</div>
					)}
					{connected && !auto && (
						<small>
							Tải lại tiện ích NextSocial 1.7.0 và trang Studio để bật tự tạo
							ảnh.
						</small>
					)}
					{job?.batch && (
						<button type="button" onClick={stopBatch}>
							Dừng tạo ảnh
						</button>
					)}

					{!cli && !job && (
						<button
							type="button"
							className="secondary"
							onClick={async () => {
								const ok = await checkLocal();
								local(ok);
								say(
									ok
										? "Đã kết nối gflow-cli."
										: "Chưa kết nối. Chạy scripts/start-gflow.ps1 trên máy NextSocial.",
								);
							}}
						>
							Kiểm tra gflow-cli
						</button>
					)}
					{!connected && (
						<details>
							<summary>Kết nối tiện ích Chrome</summary>
							<p>
								Mở chrome://extensions → Chế độ dành cho nhà phát triển → Tải
								tiện ích đã giải nén → chọn thư mục{" "}
								<code>tools/flow-bridge</code> trong NextSocial. Lưu bài rồi tải
								lại Studio trên https://localhost:44409.
							</p>
							<a
								href="https://flow.google.com/"
								target="_blank"
								rel="noopener noreferrer"
							>
								Mở Google Flow thủ công ↗
							</a>
						</details>
					)}
					{!job && (
						<>
							{video ? (
								<>
									{motionEditor}
									<button
										type="button"
										className="secondary"
										disabled={scenes.every((_, i) => motions[i]?.trim())}
										onClick={fillMotion}
									>
										Gợi ý chuyển động cho cảnh còn trống
									</button>
								</>
							) : (
								<details>
									<summary>Chuyển động cảnh {slot + 1}</summary>
									{motionEditor}
									<button
										type="button"
										className="secondary"
										disabled={scenes.every((_, i) => motions[i]?.trim())}
										onClick={fillMotion}
									>
										Gợi ý chuyển động cho cảnh còn trống
									</button>
								</details>
							)}
							{(video || (image && !scenes.every((s) => s.image))) && (
								<>
									{" "}
									<div className="row">
										<button
											type="button"
											disabled={!connected || !image || !prompt}
											onClick={() => start("video")}
										>
											Tạo video cảnh {slot + 1} với Flow
										</button>
										<small>
											{!image
												? "Thêm ảnh cho cảnh này."
												: !prompt
													? "Thêm chỉ dẫn chuyển động cho cảnh này."
													: connected
														? useCli
															? "Veo Lite · Gửi một clip sau khi xác nhận."
															: "Đã kết nối tiện ích Chrome."
														: "Cần tiện ích để chuyển ảnh và prompt."}
										</small>
									</div>
									<small>
										{useCli ? (
											<label>
												Giới hạn cho một video{" "}
												<select
													value={limit}
													onChange={(e) => setLimit(Number(e.target.value))}
												>
													<option value="0">0 credit</option>
													<option value="10">10 credit</option>
													<option value="20">20 credit</option>
													<option value="50">50 credit</option>
												</select>
											</label>
										) : (
											"Khung đầu · 9:16 · 3–10 giây. Bạn kiểm tra credit và bấm Generate trên Flow."
										)}
									</small>
								</>
							)}
							{!video && (
								<>
									{" "}
									<label>
										Chi tiết ảnh Flow cảnh {slot + 1}
										<textarea
											value={visualText(prompts[slot], flow.details[slot])}
											rows={5}
											maxLength={634}
											placeholder="Ai đang làm gì, ở đâu? Chi tiết nào cho thấy điều vừa xảy ra?"
											onChange={(e) => editVisual(e.target.value)}
										/>
									</label>
									<details>
										<summary>Phong cách và góc máy</summary>
										<label>
											Phong cách chung cho 6 cảnh
											<select
												value={flow.style}
												onChange={(e) =>
													direct({
														...flow,
														style: e.target.value as FlowDirection["style"],
													})
												}
											>
												{Object.entries(styles).map(([id, [name]]) => (
													<option key={id} value={id}>
														{name}
													</option>
												))}
											</select>
										</label>
										<label>
											Giữ nhất quán giữa các cảnh
											<textarea
												maxLength={260}
												rows={2}
												placeholder="Nhân vật, trang phục, màu sắc, địa điểm cần giữ nguyên"
												value={flow.continuity}
												onChange={(e) =>
													direct({ ...flow, continuity: e.target.value })
												}
											/>
										</label>
										<label>
											Góc máy cảnh {slot + 1}
											<select
												value={flow.shots[slot]}
												onChange={(e) =>
													direct({
														...flow,
														shots: flow.shots.map((v, i) =>
															i === slot ? Number(e.target.value) : v,
														),
													})
												}
											>
												{shots.map((shot, i) => (
													<option key={shot.label} value={i}>
														{shot.label}
													</option>
												))}
											</select>
										</label>
									</details>
									<label className="story-lines">
										<input
											type="checkbox"
											checked={withLines}
											onChange={(e) =>
												shareLines(e.target.checked ? batch : null)
											}
										/>
										Gửi kèm lời đọc cảnh trước và cảnh hiện tại cho Flow để nối
										mạch kể
									</label>
									<details>
										<summary>Xem prompt ảnh gửi sang Flow</summary>
										<p style={{ whiteSpace: "pre-wrap" }}>
											{brief(slot) || "Nhập mô tả ảnh hoặc chi tiết cảnh."}
										</p>
									</details>
									{connected && !images && (
										<p role="status">
											Để tạo ảnh, tải lại tiện ích Chrome NextSocial 1.7.0 rồi
											tải lại Studio sau khi lưu.
										</p>
									)}
									<div className="row">
										{(!useCli || !image) && (
											<button
												type="button"
												className={
													auto && nextImages().length ? "secondary" : undefined
												}
												data-flow-approve={auto && !image ? "true" : undefined}
												onClick={() =>
													auto && !image
														? begin(crypto.randomUUID(), true)
														: start("image")
												}
												disabled={!connected || !images || !brief(slot)}
											>
												{auto && image ? "Tạo thủ công" : "Tạo ảnh"} cảnh{" "}
												{slot + 1} với Flow{auto && !image ? " · 0 credit" : ""}
											</button>
										)}
									</div>
								</>
							)}
						</>
					)}
					{job && !job.batch && (
						<>
							<strong>
								Cảnh {job.slot + 1} ·{" "}
								{job.file
									? "Đã nhận tệp"
									: picture
										? "Chờ ảnh từ Flow"
										: "Chờ clip từ Flow"}
							</strong>
							{stale ? (
								<p role="alert">
									Ảnh, prompt hoặc clip gốc đã đổi. Hãy bỏ yêu cầu và tạo lại.
								</p>
							) : (
								<>
									{job.file &&
										preview &&
										(picture ? (
											<Image
												unoptimized
												width={180}
												height={320}
												src={preview}
												alt="Ảnh trả về từ Google Flow"
												style={{
													display: "block",
													maxWidth: "100%",
													maxHeight: 320,
													objectFit: "contain",
												}}
											/>
										) : (
											<video
												src={preview}
												controls
												playsInline
												muted
												style={{
													display: "block",
													maxWidth: "100%",
													maxHeight: 300,
												}}
											/>
										))}
									{job.slot !== slot ? (
										<button type="button" onClick={() => choose(job.slot)}>
											Về cảnh {job.slot + 1}
										</button>
									) : (
										job.file && (
											<button
												type="button"
												onClick={async () => {
													if (
														!job.file ||
														stale ||
														((job.previous || (picture && job.image)) &&
															!confirm(
																picture
																	? "Thay ảnh và gỡ clip cũ của cảnh này?"
																	: "Thay clip hiện tại của cảnh này?",
															))
													)
														return;
													await accept(job.file, picture ? "image" : "motion");
													update(undefined);
													say("");
												}}
											>
												Áp dụng {picture ? "ảnh" : "clip"} vào cảnh{" "}
												{job.slot + 1}
											</button>
										)
									)}
								</>
							)}
							<button
								type="button"
								className="secondary"
								onClick={() => {
									update(undefined);
									if (job.local) controller.current?.abort();
									else signal("cancel", job);
									say(
										"Đã ngừng nhận tệp. Tác vụ trên Flow vẫn do bạn quản lý.",
									);
								}}
							>
								{picture && job.image && job.file
									? "Giữ ảnh cũ"
									: picture
										? "Ngừng nhận ảnh"
										: "Ngừng nhận clip"}
							</button>
						</>
					)}
				</div>
			</div>
		</fieldset>
	);
}
