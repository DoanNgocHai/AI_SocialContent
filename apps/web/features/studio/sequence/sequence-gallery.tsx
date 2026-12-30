import {
	BoardImage,
	type Sequence,
	type SequenceShot,
	sequenceFrames,
} from "@ns/contracts";
import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import { request } from "../../../lib/api";
import { type ClipMode, estimateOmni } from "./clip-cost";
import { clipPrompt, runMediaQueue, uploadMovie } from "./image-queue";
import css from "./sequence.module.css";
import { assetUrl } from "./sequence-export";
import { tepClips } from "./tep-catalog";
import {
	catalog,
	placeClips,
	suggest,
	type TepJob,
	usesTep,
} from "./tep-library";

type Props = {
	movement?: string;
	apiBase: string;
	path: string;
	planPath: string;
	plan: Sequence;
	revision: number;
	persist: (plan: Sequence, expected: number) => Promise<number>;
	run: (job: () => Promise<void>) => Promise<void>;
	dirty: boolean;
	locked: boolean;
	index: number;
	select: (i: number) => void;
	direction: (i: number) => string;
	save: () => void;
	edit: (patch: Partial<SequenceShot>) => void;
	approvePage: (start: number) => void;
};
export function Frame({
	apiBase,
	path,
	digest,
}: {
	apiBase: string;
	path: string;
	digest: string;
}) {
	const [url, set] = useState("");
	useEffect(() => {
		const ctrl = new AbortController();
		request(apiBase, path + "/image/" + digest, { signal: ctrl.signal })
			.then((raw) => {
				const image = BoardImage.parse(raw);
				set("data:" + image.mime + ";base64," + image.data);
			})
			.catch(() => {
				if (!ctrl.signal.aborted) set("error");
			});
		return () => ctrl.abort();
	}, [apiBase, path, digest]);
	if (!url || url === "error")
		return <span>{url ? "Không tải được ảnh" : "Đang tải…"}</span>;
	return (
		<Image
			unoptimized
			width={720}
			height={1280}
			src={url}
			alt="Ảnh phân cảnh"
		/>
	);
}
export function SequenceGallery({
	movement,
	apiBase,
	path,
	planPath,
	plan,
	revision,
	persist,
	run,
	dirty,
	locked,
	index,
	select,
	direction,
	save,
	edit,
	approvePage,
}: Props) {
	const focus = useRef<HTMLDivElement>(null);
	const [progress, report] = useState("");
	const [stopping, stop] = useState(false);
	const active = useRef<AbortController | null>(null);
	const finish = useRef(false);
	useEffect(() => {
		function warn(event: BeforeUnloadEvent) {
			if (active.current) {
				event.preventDefault();
				event.returnValue = "";
			}
		}
		window.addEventListener("beforeunload", warn);
		return () => {
			window.removeEventListener("beforeunload", warn);
			active.current?.abort();
		};
	}, []);
	const { shots } = plan;
	const shot = shots[index];
	const frames = sequenceFrames(shots);
	const frame = frames[index];
	const scene = frames.filter((f) => f.sceneNo === frame.sceneNo);
	const image = shot.image;
	const picker = useRef<HTMLInputElement>(null);
	const [uploading, setUploading] = useState(false);
	const [clipError, showError] = useState("");
	async function uploadClip(file: File) {
		if (!image) return;
		showError("");
		if (file.size > 15 * 1024 * 1024) {
			showError("Tệp vượt 15 MB.");
			return;
		}
		setUploading(true);
		try {
			const digest = await uploadMovie(apiBase, path, file);
			edit({ image: { ...image, clipDigest: digest } });
		} catch {
			showError(
				"Không nhận được clip. Kiểm tra MP4 H.264 dài 3–10 giây và thử lại.",
			);
		} finally {
			setUploading(false);
		}
	}
	const [videoJob, setVideoJob] = useState(false);
	const cap = useRef<HTMLSelectElement>(null);
	const clips = shots.flatMap((s, i) =>
		s.image?.approved && !s.image.clipDigest ? [i] : [],
	);
	const [clipMode, chooseMode] = useState<ClipMode>("free");
	const durations = clips.map((i) => shots[i].durationMs);
	const estimate = estimateOmni(durations);
	const hold = estimate.held
		? "Giữ khung cuối ở " + estimate.held + " cảnh dài hơn clip."
		: "";
	const missing = shots.flatMap((s, i) => (s.image ? [] : [i]));
	const approved = shots.filter((s) => s.image?.approved).length;
	const start = Math.floor(index / 8) * 8;
	const busy = locked || !!progress;
	const tep = usesTep(plan);
	const [source, setSource] = useState("animate");
	const useFlow = tep && source === "flow";
	const dynamic = !!tep && source === "animate";
	const localCount = tep
		? shots.filter((s) => tepClips.has(s.image?.clipDigest ?? "")).length
		: 0;
	const [choices, setChoices] = useState<Record<string, number>>({});
	const keyFor = (s: SequenceShot) =>
		JSON.stringify([
			s.id,
			s.visual,
			s.motion,
			s.narration,
			s.characters,
			s.location,
		]);
	const localJobs =
		tep && !useFlow
			? shots.flatMap((s, index) => {
					if (s.image || (dynamic && s.durationMs > 10000)) return [];
					const asset = choices[keyFor(s)] ?? suggest(plan, s);
					return asset === undefined || asset < 0 ? [] : [{ index, asset }];
				})
			: [];
	const suggested = new Map(
		localJobs.map(({ index, asset }) => [index, asset]),
	);
	const flowJobs = missing.filter((i) => !suggested.has(i));
	const choice =
		dynamic && image
			? (choices[keyFor(shot)] ?? -1)
			: (suggested.get(index) ?? -1);
	async function bake(jobs: TepJob[]) {
		if (active.current || busy || !jobs.length) return;
		const replace =
			dynamic && jobs.length === 1 && !!shots[jobs[0].index].image;
		if (
			!confirm(
				dynamic
					? (replace
							? "Thay ảnh và clip của khung này, bỏ duyệt để kiểm tra lại? "
							: "Dựng " +
								jobs.length +
								" cảnh Tép trên máy và lưu từng khung trống? ") +
							"Chuyển động theo thời lượng hiện tại. Không gọi Flow."
					: "Lưu bản nháp và thêm " +
							jobs.length +
							" clip 2D có sẵn vào khung trống? Không gọi Flow. Xem và duyệt từng cảnh trước khi xuất.",
			)
		)
			return;
		const ctrl = new AbortController();
		active.current = ctrl;
		finish.current = false;
		setVideoJob(true);
		try {
			await placeClips({
				dynamic,
				replace,
				apiBase,
				path,
				plan,
				revision,
				dirty,
				persist,
				signal: ctrl.signal,
				jobs,
				stopping: () => finish.current,
				report,
			});
			select(jobs[0].index);
		} finally {
			active.current = null;
			stop(false);
			report("");
			setVideoJob(false);
		}
	}
	async function queue(
		targets: number[],
		video = false,
		limit = 0,
		mode: ClipMode = "free",
	) {
		if (active.current || busy || !targets.length) return;
		const jobs = targets.map((i) => ({
			i,
			id: shots[i].id,
			prompt: video ? clipPrompt(shots[i], movement) : direction(i),
		}));
		const long = jobs.find((j) => j.prompt.length > (video ? 600 : 1600));
		if (long) {
			select(long.i);
			throw Error(
				"Prompt shot " +
					(long.i + 1) +
					(video
						? " vượt 600 ký tự. Rút gọn chuyển động."
						: " vượt 1.600 ký tự. Rút gọn mô tả hoặc hồ sơ series."),
			);
		}
		const quote =
			video && mode !== "free"
				? estimateOmni(targets.map((i) => shots[i].durationMs))
				: undefined;
		if (quote) {
			if (
				!confirm(
					"Xác nhận dùng tối đa " +
						quote.total +
						" credit Flow cho " +
						jobs.length +
						" clip còn thiếu?\nOmni Flash 1.2 · 360p · 1 credit/giây · 1 kết quả mỗi ảnh đã duyệt.\nThời lượng từng clip (giây): " +
						quote.seconds.join(", ") +
						".\n" +
						hold +
						"\nDừng nếu không đọc được giá hoặc vượt trần từng clip. Khi dừng, các clip đã gửi vẫn có thể bị tính phí.",
				)
			)
				return;
			chooseMode("free");
		} else if (video) {
			if (
				!confirm(
					"Gửi " +
						jobs.length +
						(approved < shots.length
							? " ảnh đã duyệt (bỏ qua khung chưa duyệt)"
							: " ảnh đã duyệt") +
						" và chỉ dẫn chuyển động đến Google Flow (Veo Lite)? Tối đa " +
						limit +
						" credit cho toàn bộ lượt này. Tự lưu từng clip. Giữ tab mở đến khi xong." +
						(targets.some((i) => shots[i].image?.clipDigest)
							? " Clip mới sẽ thay clip hiện tại."
							: "") +
						(jobs.length === 1 ? "\n\n" + jobs[0].prompt : ""),
				)
			)
				return;
		} else if (
			!confirm(
				(targets.some((i) => shots[i].image?.clipDigest)
					? "Ảnh mới sẽ thay ảnh hiện tại và gỡ clip của khung này. "
					: "") +
					"Gửi " +
					jobs.length +
					" mô tả ảnh (gồm thông tin series nếu có) tới Google Flow? Cảnh có nhân vật sẽ gửi kèm ảnh mẫu đã chọn, ảnh đã duyệt hoặc ảnh vừa tạo cùng nhóm nhân vật nếu có. Chỉ tạo khi giá 0 credit. Tự lưu bản nháp và từng ảnh. Giữ tab mở đến khi xong.",
			)
		)
			return;
		const ctrl = new AbortController();
		active.current = ctrl;
		finish.current = false;
		stop(false);
		try {
			setVideoJob(video);
			await runMediaQueue({
				omni: quote
					? {
							id: crypto.randomUUID(),
							total: quote.total,
							seconds: quote.seconds,
							confirmed: true,
						}
					: undefined,
				movement,
				kind: video ? "video" : "image",
				limit,
				apiBase,
				path,
				planPath,
				plan,
				revision,
				dirty,
				jobs,
				signal: ctrl.signal,
				stopping: () => finish.current,
				report,
				select,
				persist,
			});
		} finally {
			active.current = null;
			report("");
			stop(false);
		}
	}
	function accept() {
		if (!image) return;
		edit({ image: { ...image, approved: !image.approved } });
		if (!image.approved) {
			const next = shots.findIndex(
				(s, i) => i > index && s.image && !s.image.approved,
			);
			if (next >= 0) select(next);
		}
	}
	return (
		<section className={css.gallery} aria-label="Duyệt ảnh phân cảnh">
			{tep && (
				<div className={css.budget}>
					<label>
						Nguồn hoạt hình Tép
						<select
							disabled={busy}
							value={source}
							onChange={(e) => setSource(e.target.value)}
						>
							<option value="animate">Dựng 2D theo lời · Trên máy</option>
							<option value="library">Ưu tiên clip Tép dựng sẵn</option>
							<option value="flow">Google Flow · Tạo ảnh mới</option>
						</select>
					</label>
					{dynamic ? (
						<>
							<small>
								{localJobs.length} khung sẵn sàng · {flowJobs.length} khung cần
								chọn động tác hoặc chia ngắn · {shots.length - missing.length}{" "}
								khung đã có hình
							</small>
							<small>
								Mỗi cảnh tối đa 10 giây. Thêm bản thu trước khi dựng để Tép mở
								miệng theo giọng. Khi đổi lời hoặc thời lượng, dựng lại riêng
								khung đó.
							</small>
						</>
					) : (
						<>
							<small>
								{localCount} clip thư viện đã dùng · {localJobs.length} gợi ý
								dựng sẵn · {flowJobs.length} khung chờ tạo ảnh
							</small>
							{!useFlow && localJobs.length > 0 && (
								<small>
									Clip thư viện là hoạt hình 2D vẽ sẵn bằng Canvas, không qua
									Google Flow.
								</small>
							)}
							{useFlow && missing.length > 0 && (
								<small>
									Tạo ảnh bằng Flow, duyệt ảnh rồi tạo clip chuyển động bằng
									Veo. Mỗi lượt gửi cần xác nhận riêng. Khung đã có ảnh hoặc
									clip được giữ nguyên.
								</small>
							)}
							{localCount > 0 && (
								<small>
									Muốn thay một clip thư viện, chọn khung đó rồi tạo lại ảnh
									bằng Flow trước khi tạo chuyển động.
								</small>
							)}
						</>
					)}
				</div>
			)}
			{!progress && localJobs.length > 0 && (
				<div className={css.row}>
					<button
						type="button"
						disabled={busy}
						onClick={() => run(() => bake(localJobs))}
					>
						{dynamic
							? "Dựng " + localJobs.length + " cảnh Tép trên máy"
							: "Dùng " + localJobs.length + " clip 2D · 0 credit"}
					</button>
					<small>
						{dynamic
							? "Không dùng credit. Giữ nguyên các cảnh đã có hình."
							: missing.length - localJobs.length > 0
								? "Còn " +
									(missing.length - localJobs.length) +
									" khung để bạn chọn mẫu hoặc tạo bằng Flow."
								: "Đã có mẫu cho mọi khung trống."}
					</small>
				</div>
			)}
			<div className={css.row}>
				<small>
					{shots.length - missing.length}/{shots.length} ảnh · {approved} đã
					duyệt
					{approved > 0 &&
						" · " + (approved - clips.length) + "/" + approved + " clip"}
				</small>
				{dirty && (
					<button type="button" disabled={busy} onClick={save}>
						Lưu phân cảnh
					</button>
				)}
				{progress ? (
					<>
						<span role="status">{progress}</span>
						<button
							type="button"
							disabled={stopping}
							onClick={() => {
								finish.current = true;
								stop(true);
							}}
						>
							{videoJob
								? stopping
									? "Đang chờ clip hiện tại…"
									: "Dừng sau clip này"
								: stopping
									? "Đang chờ ảnh hiện tại…"
									: "Dừng sau ảnh này"}
						</button>
					</>
				) : (
					!dynamic &&
					flowJobs.length > 0 && (
						<button
							type="button"
							disabled={busy}
							className={localJobs.length ? "secondary" : ""}
							onClick={() => run(() => queue(flowJobs))}
						>
							{tep
								? "Tạo bằng Flow · " + flowJobs.length + " ảnh còn thiếu"
								: "Tạo " + missing.length + " ảnh còn thiếu · 0 credit"}
						</button>
					)
				)}
			</div>
			{!dynamic && !progress && clips.length > 0 && (
				<div className={css.budget}>
					<div className={css.row}>
						<label>
							Clip còn thiếu
							<select
								disabled={busy}
								value={clipMode}
								onChange={(e) => chooseMode(e.target.value as ClipMode)}
							>
								<option value="free">Veo Lite · Chỉ khi miễn phí</option>
								<option value="fit">Omni 360p · Theo từng cảnh</option>
							</select>
						</label>
						<button
							type="button"
							disabled={busy}
							onClick={() => run(() => queue(clips, true, 0, clipMode))}
						>
							Tạo {clips.length} clip còn thiếu ·{" "}
							{clipMode === "free" ? "0" : "tối đa " + estimate.total} credit
						</button>
					</div>
					<small>
						Omni Flash 1.2 · 360p · 1 credit/giây. Theo cảnh{" "}
						<strong>{estimate.total} credit</strong>. Chỉ tính ảnh đã duyệt chưa
						có clip.
					</small>
					{clipMode !== "free" && (
						<details>
							<summary>
								{estimate.total} giây tạo mới · {estimate.total} credit dự kiến.{" "}
								{hold}
							</summary>
							<p>
								Thời lượng làm tròn lên từng giây, từ 3 đến 10 giây mỗi clip.
								Phần thừa được cắt khi ghép. Giá thực tế theo Flow.
							</p>
							<ol>
								{clips.map((i, n) => (
									<li key={shots[i].id}>
										Khung {i + 1} ·{" "}
										{(shots[i].durationMs / 1000).toLocaleString("vi-VN")} giây
										→ {estimate.seconds[n]} giây · {estimate.seconds[n]} credit
									</li>
								))}
							</ol>
						</details>
					)}
				</div>
			)}
			<div className={css.storyGrid}>
				{shots.slice(start, start + 8).map((s, k) => (
					<button
						type="button"
						key={s.id}
						aria-label={"Xem ảnh shot " + (start + k + 1)}
						disabled={busy}
						aria-pressed={index === start + k}
						onClick={() => {
							select(start + k);
							focus.current?.scrollIntoView({ block: "center" });
						}}
					>
						<span className={css.still}>
							{s.image ? (
								<Frame
									key={s.image.digest}
									apiBase={apiBase}
									path={path}
									digest={s.image.digest}
								/>
							) : suggested.has(start + k) ? (
								<Image
									unoptimized
									width={720}
									height={1280}
									src={"/studio/tep/" + suggested.get(start + k) + ".jpg"}
									alt="Gợi ý 2D"
								/>
							) : (
								<span>Chưa có</span>
							)}
							<b>
								{start + k + 1} · {s.durationMs / 1000}s
								{s.image?.approved ? " ✓" : ""}
								{s.image?.clipDigest ? " · ▶" : ""}
							</b>
						</span>
						<span className={css.info}>
							<strong>{s.scene}</strong>
							{tep && tepClips.has(s.image?.clipDigest ?? "") && (
								<small>Clip thư viện Tép</small>
							)}
							<span>{s.narration}</span>
							<small>
								{s.image?.approved
									? "✓ Đã duyệt"
									: s.image
										? "Chờ duyệt"
										: suggested.has(start + k)
											? "Gợi ý 2D"
											: "Chưa tạo ảnh"}
							</small>
						</span>
					</button>
				))}
			</div>
			<div className={css.row}>
				<button
					type="button"
					className="secondary"
					disabled={busy || !start}
					onClick={() => select(start - 8)}
				>
					Trang trước
				</button>
				<small>
					{start + 1}–{Math.min(start + 8, shots.length)} / {shots.length}
				</small>
				<button
					type="button"
					className="secondary"
					disabled={busy || start + 8 >= shots.length}
					onClick={() => select(start + 8)}
				>
					Trang sau
				</button>
			</div>
			{shots
				.slice(start, start + 8)
				.some((s) => s.image && !s.image.approved) && (
				<button
					className="secondary"
					type="button"
					disabled={busy}
					onClick={() => approvePage(start)}
				>
					Duyệt ảnh đã tạo trên trang này
				</button>
			)}
			<div className={css.focus} ref={focus}>
				<div>
					{image ? (
						<Frame
							key={image.digest}
							apiBase={apiBase}
							path={path}
							digest={image.digest}
						/>
					) : (
						<span>Khung dọc 9:16</span>
					)}
				</div>
				<div>
					<small>
						Cảnh {frame.sceneNo} · {shot.scene} · Khung{" "}
						{scene.indexOf(frame) + 1}/{scene.length} ·{" "}
						{(shot.durationMs / 1000).toLocaleString("vi-VN", {
							maximumFractionDigits: 1,
						})}{" "}
						giây
					</small>
					<p className={css.line}>{shot.narration}</p>
					{dynamic && shot.durationMs > 10000 && (
						<small>
							Chia cảnh này thành các khung tối đa 10 giây để dựng trên máy.
						</small>
					)}
					{tep && !useFlow && (dynamic ? shot.durationMs <= 10000 : !image) && (
						<details key={shot.id} className={css.tepShelf}>
							<summary>
								{dynamic
									? "Chọn động tác Tép cho khung này"
									: "Chọn clip 2D cho khung này"}
							</summary>
							<div className={css.row}>
								<select
									aria-label="Mẫu chuyển động Tép"
									disabled={busy}
									value={choice}
									onChange={(e) =>
										setChoices({
											...choices,
											[keyFor(shot)]: Number(e.target.value),
										})
									}
								>
									<option value={-1}>Để trống · chưa dùng clip</option>
									{catalog.map(({ id: n, title }) => (
										<option value={n} key={title}>
											{title}
										</option>
									))}
								</select>
								<button
									type="button"
									disabled={busy || choice < 0}
									onClick={() => run(() => bake([{ index, asset: choice }]))}
								>
									{dynamic
										? image
											? "Dựng lại khung này"
											: "Dựng khung này"
										: "Dùng clip này"}
								</button>
							</div>
							{choice >= 0 && dynamic && (
								<TepPreview asset={choice} duration={shot.durationMs} />
							)}
							{choice >= 0 && !dynamic && (
								<video
									muted
									playsInline
									controls
									preload="none"
									aria-label="Xem thử hoạt hình Tép"
									key={choice}
									poster={"/studio/tep/" + choice + ".jpg"}
									src={"/studio/tep/" + choice + ".mp4"}
								/>
							)}
						</details>
					)}
					{image && (
						<div className={css.clip}>
							{dynamic ? (
								<small>
									{image.clipDigest
										? "Xem clip rồi duyệt trước khi xuất."
										: "Khung này chỉ có ảnh. Chọn động tác để dựng clip."}
								</small>
							) : image.approved ? (
								<>
									<div className={css.row}>
										<button
											type="button"
											disabled={busy}
											onClick={() => {
												const value = Number(cap.current?.value ?? 0);
												if (cap.current) cap.current.value = "0";
												void run(() => queue([index], true, value));
											}}
										>
											{image.clipDigest
												? "Tạo lại clip với Flow"
												: "Tạo clip với Flow"}
										</button>
										<label>
											Trần cho clip này
											<select
												key={shot.id}
												ref={cap}
												disabled={busy}
												defaultValue="0"
											>
												{[0, 10, 20, 50].map((n) => (
													<option key={n} value={n}>
														{n} credit
													</option>
												))}
											</select>
										</label>
									</div>
									<details>
										<summary>Chuyển động cho clip</summary>
										<textarea
											aria-label="Chuyển động cho clip"
											disabled={busy}
											value={shot.motion}
											onChange={(e) => edit({ motion: e.target.value })}
											maxLength={380}
											rows={3}
											placeholder="Tự động chuyển động nhẹ theo ảnh gốc"
										/>
										<small>{clipPrompt(shot, movement)}</small>
									</details>
								</>
							) : (
								<small>
									{image.clipDigest
										? "Xem clip rồi duyệt ảnh để đưa vào bản dựng."
										: "Duyệt ảnh để tạo clip với Flow."}
								</small>
							)}
							{image.clipDigest && (
								<video
									muted
									controls
									playsInline
									aria-label="Clip của shot"
									src={assetUrl(apiBase, path + "/clip/" + image.clipDigest)}
								/>
							)}
							<div className={css.row}>
								<input
									hidden
									ref={picker}
									type="file"
									accept="video/mp4"
									aria-label="Clip MP4 cho shot"
									disabled={busy}
									onChange={(e) => {
										const file = e.currentTarget.files?.[0];
										e.currentTarget.value = "";
										if (file) void run(() => uploadClip(file));
									}}
								/>
								<button
									type="button"
									disabled={busy}
									className="secondary"
									onClick={() => picker.current?.click()}
								>
									{uploading
										? "Đang xử lý…"
										: image.clipDigest
											? "Thay clip"
											: "Thêm clip MP4"}
								</button>
								{image.clipDigest && (
									<button
										type="button"
										disabled={busy}
										className="secondary"
										onClick={() =>
											edit({ image: { ...image, clipDigest: undefined } })
										}
									>
										Gỡ clip
									</button>
								)}
							</div>
							<small>
								{clipError ||
									"H.264 · 3–10 giây · ≤ 15 MB · Cắt dọc 9:16, bỏ tiếng gốc"}
							</small>
						</div>
					)}
					<label>
						Chỉ dẫn ảnh
						<textarea
							rows={4}
							maxLength={480}
							value={shot.visual}
							disabled={busy}
							placeholder="Để trống để dùng lời kể"
							onChange={(e) => edit({ visual: e.target.value })}
						/>
					</label>
					{!dynamic && (
						<details>
							<summary>
								Prompt gửi Flow · {direction(index).length}/1600
							</summary>
							<p>{direction(index)}</p>
						</details>
					)}
					<div className={css.row}>
						{image && (
							<button type="button" disabled={busy} onClick={accept}>
								{image.approved ? "Bỏ duyệt" : "Duyệt ảnh"}
							</button>
						)}
						{!dynamic && (
							<button
								type="button"
								className={image ? "secondary" : ""}
								disabled={busy}
								onClick={() => run(() => queue([index]))}
							>
								{tep && image && tepClips.has(image.clipDigest ?? "")
									? "Tạo lại ảnh bằng Flow"
									: image
										? "Tạo lại ảnh"
										: "Tạo ảnh này"}
							</button>
						)}
						{image?.prior && (
							<button
								type="button"
								className="secondary"
								disabled={busy}
								onClick={() => {
									if (image.prior)
										edit({
											image: {
												digest: image.prior,
												prior: image.digest,
												approved: false,
											},
										});
								}}
							>
								Đổi về ảnh trước
							</button>
						)}
					</div>
					<small>
						Sửa chỉ dẫn rồi chọn Tạo lại để thay ảnh. Lưu phân cảnh để giữ lựa
						chọn duyệt.
					</small>
				</div>
			</div>
		</section>
	);
}

function TepPreview({ asset, duration }: { asset: number; duration: number }) {
	const ref = useRef<HTMLCanvasElement>(null);
	const [playing, play] = useState(false);
	useEffect(() => {
		let disposed = false,
			frame = 0;
		const ctx = ref.current?.getContext("2d");
		if (!ctx) return;
		void import("./tep-art").then(({ createArtist }) => {
			if (disposed) return;
			const draw = createArtist(ctx);
			if (!playing) {
				draw(asset, 0.64, duration * 0.00064, 0);
				return;
			}
			const start = performance.now();
			function tick(now: number) {
				const u = Math.min(1, Math.max(0, (now - start) / duration));
				draw(asset, u, (u * duration) / 1000, 0);
				if (u < 1) frame = requestAnimationFrame(tick);
				else play(false);
			}
			frame = requestAnimationFrame(tick);
		});
		return () => {
			disposed = true;
			cancelAnimationFrame(frame);
		};
	}, [asset, duration, playing]);
	return (
		<div>
			<canvas
				ref={ref}
				width={720}
				height={1280}
				aria-label="Xem động tác Tép"
			/>
			<button
				type="button"
				className="secondary"
				onClick={() => play(!playing)}
			>
				{playing ? "Dừng xem" : "Xem động tác · " + duration / 1000 + "s"}
			</button>
		</div>
	);
}
