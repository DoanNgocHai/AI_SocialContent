import {
	BoardAsset,
	BoardImage,
	type BoardShot,
	BoardView,
	type CreativeMode,
	creativePrompt,
	creativeSchema,
	type FilmScene,
	imageDirection,
	productionBrief,
	providerInstruction,
	Storyboard,
	StudioCommand,
	StudioResult,
	VideoSkillLibrary,
} from "@ns/contracts";
import { useSearchParams } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { errorStatus, request } from "../../../lib/api";
import { photo } from "../media/studio-media";
import { SequenceEditor } from "../sequence/sequence-editor";
import styles from "./board.module.css";
import { suitcase } from "./board-example";
import { Coverage, coverageRows, points } from "./coverage";
import { type Brief, Director } from "./director";
import { empty, initial } from "./initial";
import { mandelaFor } from "./mandela";
import { applyPack, selectedPack } from "./video-skills";
import { VideoSkills } from "./video-skills/editor";

const mandelaPoints = [
	"Ví dụ minh họa",
	"Hiệu ứng Mandela là gì?",
	"Vì sao ký ức có thể sai?",
	"Giới hạn của sự đồng thuận",
	"Cách kiểm tra",
];
function exampleShots(sample?: ReturnType<typeof mandelaFor>) {
	if (sample) {
		const rows = sample.shots.map(({ frame, point, ...row }) => ({
			...empty(),
			...row,
		}));
		return {
			shots: rows,
			mustCover: sample.shots
				.slice(1)
				.map((s) => s.point)
				.join("\n"),
			coverage: sample.shots.slice(1).map(({ point }, i) => ({
				point,
				id: rows[i + 1].id,
				quote: rows[i + 1].narration,
			})),
		};
	}
	const rows = suitcase.map((row) => ({ ...empty(), ...row }));
	return {
		shots: rows,
		mustCover: mandelaPoints.join("\n"),
		coverage: mandelaPoints.map((point, i) => ({
			point,
			id: rows[i + 1].id,
			quote: rows[i + 1].narration,
		})),
	};
}
type Props = {
	channelId: string;
	sourceText: string;
	onDirty: (value: boolean) => void;
	apiBase: string;
	base: string;
	itemId: string;
	version: number;
	title: string;
	canWrite: (mode: CreativeMode) => boolean;
	resolveModel: (mode: CreativeMode) => Promise<string>;
	locked: boolean;
	work: (v: boolean) => void;
	apply: (b: Storyboard, images: string[], auto?: boolean) => void;
	scenes: FilmScene[];
	prompts: string[];
};
function post(data: unknown) {
	return {
		method: "POST",
		headers: { "Content-Type": "application/json", "X-NextSocial": "1" },
		body: JSON.stringify(data),
	};
}
export function Board({
	channelId,
	sourceText,
	onDirty,
	apiBase,
	base,
	itemId,
	version,
	title,
	canWrite,
	resolveModel,
	locked,
	work,
	apply,
	scenes,
	prompts,
}: Props) {
	const [advanced, customize] = useState(false);
	const [previous, remember] = useState<{
		board: Storyboard;
		dirty: boolean;
		count: number;
	}>();
	const [useSource, include] = useState(false);
	const [excerpt, revise] = useState(sourceText);
	const preview = useRef<HTMLDialogElement>(null);
	const [pending, show] = useState<{
		model: string;
		system: string;
		text: string;
		finish: (send: boolean) => void;
	}>();
	const [longMode, selectLong] = useState<boolean>();
	const params = useSearchParams();
	const [seed] = useState(() => {
		const draft = initial(title, "manual");
		if (params.get("item") === itemId && version === 1 && params.has("start")) {
			draft.style =
				["", "Phim đời thường", "Tài liệu cận cảnh", "Hoài niệm Việt Nam"][
					Number(params.get("look"))
				] ?? "";
			if (params.get("start") === "idea" && sourceText.trim().length <= 500)
				draft.topic = sourceText.trim() || title;
			if (params.get("start") === "script")
				draft.sequence = { source: sourceText, shots: [], pace: 4 };
		}
		return draft;
	});
	const root = base + "/studio-ai",
		path = root + "/board/" + itemId + "/" + version;
	const [library, loadSkills] = useState<VideoSkillLibrary>();
	const [board, set] = useState<Storyboard>(),
		[rev, saved] = useState(0),
		[dirty, mark] = useState(false),
		[note, tell] = useState(""),
		[count, number] = useState(6),
		[past, compare] = useState<ReturnType<typeof BoardView.parse>>(),
		[urls, cache] = useState<Record<string, string>>({});
	useEffect(() => {
		const ctrl = new AbortController();
		Promise.all([
			request(apiBase, path, { signal: ctrl.signal }),
			request(apiBase, root + "/video-skills", { signal: ctrl.signal })
				.then((raw) => VideoSkillLibrary.parse(raw))
				.catch(() => undefined),
		])
			.then(([raw, lib]) => {
				if (ctrl.signal.aborted) return;
				loadSkills(lib);
				const pin = lib?.channels.find((c) => c.id === channelId)?.videoDefault;
				const skill =
					pin &&
					lib?.skills.find(
						(v) => v.skillId === pin.skillId && v.revision === pin.revision,
					);
				const view = BoardView.parse(raw);
				saved(view.revision);
				set(
					view.board ??
						(skill
							? {
									...seed,
									sequence: seed.sequence
										? {
												...seed.sequence,
												pace: skill.production?.pace ?? seed.sequence.pace,
											}
										: undefined,
									skills: applyPack(skill, seed.skills),
								}
							: seed),
				);
				if (
					view.board &&
					view.board.shots.length >= 3 &&
					view.board.shots.length <= 12
				)
					number(view.board.shots.length);
			})
			.catch(() => {
				if (!ctrl.signal.aborted)
					tell("Không tải được phân cảnh. Hãy tải lại trang.");
			});
		return () => ctrl.abort();
	}, [apiBase, path, seed, channelId, root]);
	useEffect(() => {
		onDirty(dirty);
		if (!dirty) return;
		function warn(e: BeforeUnloadEvent) {
			e.preventDefault();
			e.returnValue = true;
		}
		window.addEventListener("beforeunload", warn);
		return () => window.removeEventListener("beforeunload", warn);
	}, [dirty, onDirty]);
	if (!board) return <small>{note || "Đang tải phân cảnh…"}</small>;
	const long =
		longMode ??
		(!!board.sequence ||
			(params.get("start") === "idea" &&
				params.get("item") === itemId &&
				!rev));
	const b = board,
		shots = b.shots;
	const legacyKnowledge =
		b.skills.story.instruction.startsWith(
			"Mở bằng một tình huống có thể phân loại.",
		) && !b.skills.source;
	const sample = mandelaFor(selectedPack(b.skills)?.name);
	const gallery = [...new Set(shots.flatMap((s) => s.images))];
	const ready =
		shots.length === 6 && shots.every((s) => s.seconds === 10 && s.approved);
	function change(data: Partial<Storyboard>) {
		if (data.topic !== undefined && data.topic !== b.topic) include(false);
		if (
			data.topic !== undefined &&
			data.topic !== b.topic &&
			data.ideas !== undefined
		) {
			data = {
				coverage: undefined,
				publication: undefined,
				ideaOrigin: undefined,
				ideas: [],
				recommended: undefined,
				rationale: undefined,
				choice: "",
				continuity: undefined,
				...data,
			};
		}
		set({ ...b, ...data });
		mark(true);
		tell("");
	}
	function edit(i: number, patch: Partial<BoardShot>) {
		change({
			shots: shots.map((s, j) =>
				j === i ? { ...s, approved: false, ...patch } : s,
			),
		});
	}
	async function run(fn: () => Promise<unknown>) {
		work(true);
		tell("Đang xử lý…");
		try {
			await fn();
			tell((current) => (current === "Đang xử lý…" ? "" : current));
		} catch (e) {
			tell(
				errorStatus(e) === 409
					? "Có phiên bản mới. Sao chép phần sửa trước khi tải lại."
					: e instanceof Error && e.name === "Error"
						? e.message
						: "Dữ liệu không hợp lệ hoặc không thể kết nối. Kiểm tra các trường và thử lại.",
			);
		} finally {
			work(false);
		}
	}
	async function save(next: Storyboard, expected = rev) {
		const view = BoardView.parse(
			await request(
				apiBase,
				path,
				post({ revision: expected, board: Storyboard.parse(next) }),
			),
		);
		saved(view.revision);
		remember(undefined);
		set(next);
		mark(false);
		compare(undefined);
		tell("Đã lưu bản " + view.revision);
		return view.revision;
	}
	async function load(id: string) {
		if (urls[id]) return urls[id];
		const img = BoardImage.parse(await request(apiBase, path + "/image/" + id));
		const url = "data:" + img.mime + ";base64," + img.data;
		cache((m) => ({ ...m, [id]: url }));
		return url;
	}
	async function attach(i: number, file: File) {
		if (file.size > 3145728) throw Error("Chọn ảnh tối đa 3 MiB.");
		await photo(file);
		const data = await new Promise<string>((resolve, reject) => {
			const reader = new FileReader();
			reader.onload = () => resolve(String(reader.result).split(",")[1]);
			reader.onerror = reject;
			reader.readAsDataURL(file);
		});
		const { digest } = BoardAsset.parse(
			await request(
				apiBase,
				path + "/image",
				post(BoardImage.parse({ mime: file.type, data })),
			),
		);
		cache((m) => ({ ...m, [digest]: "data:" + file.type + ";base64," + data }));
		edit(i, {
			images: [...new Set([...shots[i].images, digest])],
			chosen: digest,
			crop: 50,
		});
	}
	const desired = count;
	async function generate(mode: CreativeMode, i = 0, brief?: Brief) {
		const count = brief ? 6 : desired;
		if (mode === "shot" && !shots[i].narration.trim())
			throw Error("Nhập lời đọc trước khi chỉ đạo hình.");
		if (
			mode === "story" &&
			shots.slice(0, count).filter((s) => s.approved || s.locked).length ===
				count
		)
			throw Error("Mở khóa hoặc bỏ duyệt ít nhất một cảnh để viết lại.");
		const required = points(b.mustCover);
		if (brief && !required.length && b.coverage?.length)
			required.push(...new Set(b.coverage.map((row) => row.point)));
		if (required.length > 12 || required.some((x) => x.length > 180))
			throw Error("Nhập tối đa 12 ý, mỗi ý tối đa 180 ký tự.");
		if (!b.topic.trim()) throw Error("Nhập chủ đề trước.");
		if (
			mode === "story" &&
			shots.slice(count).some((s) => s.locked || s.approved)
		)
			throw Error("Tăng số cảnh để giữ các cảnh đã khóa hoặc duyệt.");
		function neighbor(s?: BoardShot) {
			return (
				s && {
					line: s.narration,
					visual: s.visual,
					camera: s.camera,
					transition: s.transition,
				}
			);
		}
		const gaps =
			mode === "story" && b.coverage?.length
				? coverageRows(b)
						.filter((row) => row.index < 0)
						.map((row) => row.point)
				: [];
		const text = JSON.stringify({
			direction: brief?.direction,
			production: productionBrief(b.skills.production),
			priorNarration:
				brief && shots.some((s) => s.narration)
					? shots.map((s) => s.narration)
					: undefined,
			article: brief
				? brief.article
				: useSource && mode !== "shot"
					? excerpt.trim()
					: undefined,
			missingFromPreviousDraft: gaps.length ? gaps : undefined,
			topic: b.topic,
			mustCover: required,
			facts: b.facts,
			audience: b.audience,
			goal: b.goal,
			style: b.style,
			continuity: mode === "ideas" ? undefined : b.continuity,
			choice: mode === "ideas" ? undefined : b.choice,
			context:
				mode === "shot"
					? {
							previous: neighbor(shots[i - 1]),
							index: i + 1,
							seconds: shots[i].seconds,
							reveal: shots[i].reveal,
							visual: shots[i].visual,
							current: shots[i].narration,
							purpose: shots[i].purpose,
							camera: shots[i].camera,
							next: neighbor(shots[i + 1]),
						}
					: mode === "story"
						? shots.flatMap((s, j) =>
								s.locked || s.approved
									? [
											{
												keep: j + 1,
												line: s.narration,
												visual: s.visual,
												camera: s.camera,
											},
										]
									: [],
							)
						: undefined,
		});
		if (text.length > 7200)
			throw Error(
				`Nội dung gửi dài ${text.length}/7200 ký tự. Hãy rút gọn trích đoạn hoặc bỏ chọn bài gốc.`,
			);
		const n = mode === "shot" ? 1 : mode === "ideas" ? 5 : count;
		const model = await resolveModel(mode);
		const skill = { ...b.skills[mode], model };
		const system = providerInstruction(
			model.split(":")[0],
			creativePrompt(skill.instruction, mode === "ideas", n),
			creativeSchema(mode, n),
		);
		const dialog = preview.current;
		if (!dialog) return;
		const ok = await new Promise<boolean>((finish) => {
			show({ model, system, text, finish });
			dialog.showModal();
		});
		if (!ok) {
			tell("Chưa gửi.");
			return;
		}
		const runId = crypto.randomUUID();
		const cmd = StudioCommand.parse({
			task: "creative",
			mode,
			...skill,
			packId: b.skills.production?.packId,
			skillRef: b.skills.source,
			count: mode === "story" ? count : 6,
			text,
			runId,
			itemId,
			version,
			consent: model.includes(":") ? true : undefined,
		});
		const reply = StudioResult.parse(
			await request(apiBase, root, post(cmd), 170000),
		);
		if (
			reply.task !== "creative" ||
			reply.output.mode !== mode ||
			reply.model !== model
		)
			throw Error(
				reply.task === "error"
					? "AI chưa tạo được bản hợp lệ · " + reply.reason
					: "Sai loại kết quả",
			);
		const origin = { skill, mode, runId, input: text, system };
		const out = reply.output;
		if (out.mode === "ideas")
			change({
				ideas: out.ideas,
				ideaOrigin: origin,
				recommended: out.recommended,
				rationale: out.rationale,
				choice:
					b.choice.trim() && !b.ideas.includes(b.choice)
						? b.choice
						: out.ideas[out.recommended],
			});
		else if (out.mode === "shot") {
			edit(i, { ...out.shots[0], origin, chosen: undefined });
		} else {
			const meta = {
				continuity: shots.some((s) => s.locked || s.approved)
					? (b.continuity ?? out.continuity)
					: out.continuity,
				publication: out.publication,
			};
			const next = out.shots.map((row, j) => {
				const old = shots[j];
				return old?.locked || old?.approved
					? old
					: {
							...empty(),
							...row,
							seconds: Math.floor(60 / count) + (j < 60 % count ? 1 : 0),
							origin,
							id: old?.id ?? crypto.randomUUID(),
							images: old?.images ?? [],
							verify: true,
						};
			});
			const links = required.length
				? required
				: points(out.coverage.map((x) => x.point).join("\n"));
			const coverage = links.map((point) => {
				const link = out.coverage.find((x) => x.point === point);
				const quote = link?.quote.trim() ?? "";
				const target = link && next[link.scene - 1];
				return quote && target?.narration.includes(quote)
					? { point, id: target.id, quote }
					: { point, quote: "" };
			});
			remember(brief ? { board: b, dirty, count: desired } : undefined);
			if (brief) number(6);
			change({ ...meta, coverage, shots: next });
		}
		tell("Đã tạo nháp. Kiểm tra trước khi lưu.");
	}
	async function transfer(next: Storyboard, auto = false) {
		const images = [];
		for (const s of next.shots)
			images.push(
				s.chosen
					? await photo(
							await (await fetch(await load(s.chosen))).blob(),
							s.crop,
						)
					: "",
			);
		if (next !== b || dirty) await save(next);
		apply(next, images, auto);
	}
	function approve() {
		if (
			!confirm(
				"Chuyển 6 cảnh sang nháp dựng? Ảnh và giọng không còn khớp sẽ bị bỏ khỏi nháp. Bản đã lưu vẫn được giữ.",
			)
		)
			return;
		const next = ready
			? b
			: {
					...b,
					shots: shots.map((s) =>
						s.approved
							? s
							: {
									...s,
									approved: true,
									evidence:
										s.verify && !s.evidence.trim()
											? (
													"Người duyệt đã đối chiếu bài gốc v" +
													version +
													" · " +
													title
												).slice(0, 500)
											: s.evidence,
								},
					),
				};
		run(() => transfer(next, true));
	}
	return (
		<section className={styles.board} aria-label="Bảng phân cảnh">
			<dialog
				className={styles.previewDialog}
				ref={preview}
				aria-label="Duyệt prompt API"
				onCancel={(e) => {
					e.preventDefault();
					preview.current?.close();
				}}
				onClose={() => {
					pending?.finish(preview.current?.returnValue === "send");
					show(undefined);
					if (preview.current) preview.current.returnValue = "";
				}}
			>
				{pending && (
					<>
						<strong>Gửi tới {pending.model}</strong>
						{!advanced && (
							<p>
								{JSON.parse(pending.text).article
									? "Gửi cả nội dung bài gốc"
									: "Không gửi trường bài gốc"}{" "}
								cùng chủ đề, yêu cầu sáng tạo và lời đọc hiện có (nếu có). Một
								lần gọi AI cho 6 cảnh.
							</p>
						)}
						<p>
							Kiểm tra nội dung trước khi gửi. Kết quả sẽ thay phần nháp tương
							ứng và giữ cảnh đã khóa hoặc duyệt.
						</p>
						<details open={advanced}>
							<summary>Dữ liệu gửi đi</summary>
							<pre>{JSON.stringify(JSON.parse(pending.text), null, 2)}</pre>
						</details>
						<details>
							<summary>Chỉ dẫn và cấu trúc JSON đầy đủ</summary>
							<pre>{pending.system}</pre>
						</details>
						<div className={styles.bar}>
							<button
								type="button"
								onClick={() => preview.current?.close("cancel")}
							>
								Quay lại
							</button>
							<button
								type="button"
								onClick={() => preview.current?.close("send")}
							>
								Xác nhận gửi API
							</button>
						</div>
					</>
				)}
			</dialog>
			<div className={styles.bar}>
				<button
					type="button"
					className={long ? "secondary" : styles.primary}
					aria-pressed={!long}
					disabled={locked}
					onClick={() => selectLong(false)}
				>
					Bản 60 giây
				</button>
				<button
					type="button"
					className={long ? styles.primary : "secondary"}
					aria-pressed={long}
					disabled={locked}
					onClick={() => selectLong(true)}
				>
					Phân cảnh linh hoạt
				</button>
			</div>
			<details
				open={!long}
				key={long ? "flex" : "short"}
				className={styles.more}
			>
				<summary>
					Phong cách video ·{" "}
					{library?.skills.find(
						(s) =>
							s.skillId === b.skills.source?.skillId &&
							s.revision === b.skills.source?.revision,
					)?.name ??
						selectedPack(b.skills)?.name ??
						(legacyKnowledge ? "Kiến thức (bản cũ)" : "Tùy chỉnh")}
				</summary>
				<VideoSkills
					library={library}
					base={base}
					skills={b.skills}
					locked={locked}
					update={(skills) => {
						const seq = b.sequence;
						if (!seq || skills.production === b.skills.production)
							return change({ skills });
						const shots = seq.shots.map((shot, i) => {
							if (
								!shot.image?.approved ||
								imageDirection(
									seq,
									i,
									b.style,
									b.continuity,
									skills.production,
								) ===
									imageDirection(
										seq,
										i,
										b.style,
										b.continuity,
										b.skills.production,
									)
							)
								return shot;
							return { ...shot, image: { ...shot.image, approved: false } };
						});
						if (
							shots.some((s, i) => s !== seq.shots[i]) &&
							!confirm(
								"Mẫu thay đổi chỉ dẫn hình. Giữ ảnh và chuyển các ảnh bị ảnh hưởng về chờ duyệt?",
							)
						)
							return;
						change({
							skills,
							sequence: {
								...seq,
								shots,
								pace:
									!shots.length && skills.production
										? skills.production.pace
										: seq.pace,
							},
						});
					}}
				/>
			</details>
			{long && (
				<SequenceEditor
					setTopic={(topic) => change({ topic })}
					persist={(sequence, expected) => save({ ...b, sequence }, expected)}
					planPath={root + "/plan/" + itemId + "/" + version}
					apiBase={apiBase}
					path={path}
					board={b}
					sourceText={sourceText}
					locked={locked}
					dirty={dirty}
					canWrite={canWrite("story")}
					resolveModel={() => resolveModel("story")}
					save={() => run(() => save(b))}
					note={note}
					revision={rev}
					change={(sequence) => {
						const name = sequence.series?.characters?.[0]?.name;
						const changed =
							sequence.series?.curious &&
							name &&
							name !== b.sequence?.series?.characters?.[0]?.name;
						change({
							sequence,
							...(changed && b.style.startsWith("Hoạt hình 2D · ")
								? {
										style: "Hoạt hình 2D · " + sequence.series?.name,
										...(b.goal.startsWith("Tép quan sát,")
											? {
													goal: "Nhân vật chính quan sát, đặt câu hỏi, tự thử rồi giải thích bằng hình ảnh.",
												}
											: {}),
									}
								: {}),
						});
						remember(undefined);
					}}
					run={run}
					submit={async (cmd) =>
						StudioResult.parse(
							await request(
								apiBase,
								root,
								post({ ...cmd, itemId, version }),
								170000,
							),
						)
					}
				/>
			)}
			{!long && !advanced && (
				<Director
					setTopic={(topic) => change({ topic })}
					providerPath={"/" + base + "/ai"}
					board={b}
					source={sourceText}
					sameTopic={b.topic === title}
					canWrite={canWrite("story")}
					dirty={dirty}
					locked={locked}
					note={note}
					advanced={() => {
						remember(undefined);
						customize(true);
					}}
					accept={approve}
					save={() => run(() => save(b))}
					draft={(brief) => run(() => generate("story", 0, brief))}
					undo={
						previous
							? () => {
									set({ ...previous.board, sequence: b.sequence });
									number(previous.count);
									mark(previous.dirty);
									tell("");
									remember(undefined);
								}
							: undefined
					}
				/>
			)}
			<div hidden={long || !advanced}>
				<fieldset disabled={locked}>
					<button type="button" onClick={() => customize(false)}>
						Về trợ lý AI
					</button>
					<div className={styles.brief}>
						<label>
							Chủ đề phân cảnh
							<input
								value={b.topic}
								maxLength={500}
								onChange={(e) => change({ topic: e.target.value })}
							/>
						</label>
						<label>
							Ý cần có{" "}
							<textarea
								rows={Math.min(
									6,
									Math.max(2, (b.mustCover ?? "").split("\n").length),
								)}
								maxLength={1500}
								placeholder={
									"Mỗi dòng một ý. Để trống để AI đề xuất.\nVí dụ: Vì sao nhiều người có thể cùng nhớ sai?"
								}
								value={b.mustCover ?? ""}
								onChange={(e) => change({ mustCover: e.target.value })}
							/>
						</label>
						{sourceText.trim() && (
							<div className={styles.sourceBox}>
								<label className={styles.source}>
									<input
										type="checkbox"
										checked={useSource}
										onChange={(e) => include(e.target.checked)}
									/>
									Dùng nội dung bài gốc khi lên ý tưởng và viết cảnh
								</label>
								{useSource && (
									<>
										<textarea
											aria-label="Trích đoạn bài gốc"
											rows={4}
											value={excerpt}
											maxLength={12000}
											onChange={(e) => revise(e.target.value)}
										/>
										<small>
											Chỉnh trích đoạn cho lần gửi này. Bài gốc được giữ nguyên.
											Khi lưu phân cảnh, trích đoạn đã gửi nằm trong lịch sử
											prompt.
										</small>
									</>
								)}
							</div>
						)}
						<div className={styles.tools}>
							<label>
								Số cảnh AI{" "}
								<input
									type="number"
									min="3"
									max="12"
									value={count}
									onChange={(e) => number(+e.target.value)}
								/>
							</label>
							<button
								type="button"
								className={styles.primary}
								disabled={!canWrite("story") || count < 3 || count > 12}
								onClick={() => run(() => generate("story"))}
							>
								Viết phân cảnh
							</button>
							<button
								type="button"
								className="secondary"
								disabled={!canWrite("ideas")}
								onClick={() => run(() => generate("ideas"))}
							>
								Đề xuất 5 hướng kể
							</button>
						</div>
						{!canWrite("story") && (
							<small>
								Chưa có AI viết kịch bản khả dụng. Bạn có thể viết thủ công hoặc
								kiểm tra Cài đặt AI.
							</small>
						)}
					</div>
					<details className={styles.more}>
						<summary>Thông tin bổ sung và mẫu</summary>
						{!b.ideas.length && (
							<label>
								Hướng kể riêng
								<textarea
									value={b.choice}
									maxLength={350}
									onChange={(e) => change({ choice: e.target.value })}
								/>
							</label>
						)}
						<div className={styles.grid}>
							{(
								[
									["facts", "Dữ kiện và ví dụ cần bám sát", 800],
									["audience", "Khán giả", 160],
									["goal", "Mục tiêu", 160],
									["style", "Phong cách và chi tiết xuyên suốt", 260],
								] as const
							).map(([key, label, max]) => (
								<label key={key}>
									{label}
									<textarea
										maxLength={max}
										value={b[key] ?? ""}
										onChange={(e) => change({ [key]: e.target.value })}
									/>
								</label>
							))}
						</div>

						{b.continuity !== undefined && (
							<label>
								Quy chuẩn hình ảnh cho các cảnh
								<textarea
									value={b.continuity}
									maxLength={260}
									onChange={(e) => change({ continuity: e.target.value })}
								/>
							</label>
						)}
						<div className={styles.bar}>
							<button
								type="button"
								onClick={() => {
									if (
										confirm(
											"Thay chủ đề, các ý cần có, dữ kiện và hướng kể nháp bằng ví dụ Mandela?",
										)
									)
										change({
											topic: "Hiệu ứng Mandela",
											mustCover: mandelaPoints.join("\n"),
											facts:
												"Hiệu ứng Mandela là khi nhiều người cùng nhớ sai một chi tiết theo cách giống nhau. Ví dụ hư cấu để minh họa: hai người đều nhớ vali đỏ, nhưng ảnh gốc cho thấy vali vàng. Không kể tiểu sử. Không dùng ví dụ này làm bằng chứng nghiên cứu.",
											choice: "",
											ideas: [],
											ideaOrigin: undefined,
										});
								}}
							>
								Thử mẫu Hiệu ứng Mandela
							</button>
							{b.topic === "Hiệu ứng Mandela" && sample && (
								<details>
									<summary>Xem trước · {sample.title}</summary>
									<ol>
										{sample.shots.map((s) => (
											<li key={s.point}>
												<strong>{s.point}</strong> · {s.narration}
												<br />
												<small>
													{s.reveal} · {s.camera}
												</small>
											</li>
										))}
									</ol>
									<small>
										Tình huống hư cấu.{" "}
										<a
											href="https://pubmed.ncbi.nlm.nih.gov/36219739/"
											target="_blank"
											rel="noreferrer"
										>
											Nghiên cứu về ký ức sai chung
										</a>
									</small>
								</details>
							)}
							{b.topic === "Hiệu ứng Mandela" && (
								<button
									type="button"
									disabled={shots.some((s) => s.approved || s.locked)}
									onClick={() => {
										if (
											confirm(
												"Thay dàn ý và nháp bằng 6 cảnh biên soạn sẵn? Hãy lưu trước nếu muốn so sánh.",
											)
										)
											change({
												continuity: undefined,
												publication: undefined,
												choice:
													"Mẫu biên soạn sẵn · " +
													(sample?.title ?? "Hai lời kể và một bức ảnh"),
												style:
													"Documentary stills, vertical 9:16, natural window light. Color cards represent memories. The real suitcase is always mustard yellow.",
												...exampleShots(sample),
											});
									}}
								>
									Nạp 6 cảnh biên soạn sẵn
								</button>
							)}
							<button
								type="button"
								disabled={shots.some((s) => s.locked || s.approved)}
								onClick={() => {
									if (confirm("Thay bảng nháp bằng lời và prompt từ bản dựng?"))
										change({
											publication: undefined,
											coverage: undefined,
											shots: scenes.map((s, i) => ({
												...empty(),
												purpose: "Cảnh " + (i + 1),
												narration: s.subtitle,
												visual: prompts[i],
											})),
										});
								}}
							>
								Nhập lời và prompt từ bản dựng
							</button>
						</div>
					</details>
					{b.ideas.length > 0 && (
						<div className={styles.ideas}>
							{b.rationale && (
								<p>
									<strong>AI đề xuất hướng {(b.recommended ?? 0) + 1}</strong> ·{" "}
									{b.rationale}
								</p>
							)}
							{b.ideas.map((x) => (
								<button
									aria-pressed={b.choice === x}
									key={x}
									type="button"
									onClick={() => change({ choice: x })}
								>
									{x}
								</button>
							))}
							<label>
								Hướng kể đã chọn
								<textarea
									value={b.choice}
									maxLength={350}
									onChange={(e) => change({ choice: e.target.value })}
								/>
							</label>
						</div>
					)}
					{note && <p role="status">{note}</p>}
					<Coverage board={b} update={change} />
					<div className={styles.headline}>
						<strong>Lời kể</strong>
						<span>
							{shots.length} cảnh · {shots.reduce((n, s) => n + s.seconds, 0)}{" "}
							giây · {shots.filter((s) => s.approved).length} đã duyệt
						</span>
					</div>
					<div className={styles.lines}>
						{shots.map((s, i) => {
							const frozen = s.locked || s.approved;
							const old = past?.board?.shots.find((x) => x.id === s.id);
							return (
								<details key={s.id} className={styles.shot}>
									<summary>
										<span className={styles.num}>
											{String(i + 1).padStart(2, "0")}
										</span>
										<span>{s.narration || "Viết lời cho cảnh này"}</span>
										<small>
											{s.approved
												? "Đã duyệt"
												: s.locked
													? "Đã khóa"
													: s.verify && !s.evidence.trim()
														? "Cần nguồn"
														: s.seconds + "s"}
										</small>
									</summary>
									<div className={styles.bar}>
										<button
											type="button"
											onClick={() =>
												edit(i, { locked: !s.locked, approved: s.approved })
											}
										>
											{s.locked ? "Mở khóa" : "Khóa"}
										</button>
										<button
											type="button"
											disabled={
												s.locked ||
												(!s.approved &&
													(!s.purpose.trim() ||
														!s.narration.trim() ||
														s.visual.trim().length < 3 ||
														(s.verify && !s.evidence.trim())))
											}
											onClick={() => edit(i, { approved: !s.approved })}
										>
											{s.approved ? "Bỏ duyệt" : "Duyệt cảnh"}
										</button>
										<button
											type="button"
											disabled={
												frozen ||
												!i ||
												shots[i - 1].locked ||
												shots[i - 1].approved
											}
											onClick={() => {
												const next = [...shots];
												next[i] = shots[i - 1];
												next[i - 1] = s;
												change({ shots: next });
											}}
										>
											Lên trước
										</button>
										<button
											type="button"
											disabled={
												shots.length === 1 ||
												shots.slice(i).some((x) => x.locked || x.approved)
											}
											onClick={() =>
												change({ shots: shots.filter((x) => x !== s) })
											}
										>
											Bỏ cảnh
										</button>
									</div>
									{old && (
										<blockquote>
											Bản {past?.revision} · {old.narration} — {old.visual}
										</blockquote>
									)}
									{shots.some(
										(x) => x !== s && s.visual && x.visual === s.visual,
									) && <small>Trùng mô tả ảnh với cảnh khác.</small>}
									<fieldset className={styles.editor} disabled={frozen}>
										{(
											[
												["narration", "Lời đọc", 112],
												["purpose", "Mục đích", 160],

												["reveal", "Chi tiết mới", 160],
												["camera", "Góc máy", 120],
												["visual", "Khung hình", 480],
												["motion", "Chuyển động", 380],
												["transition", "Nối cảnh", 100],
												["sound", "Âm thanh hiện trường", 100],
												["check", "Điểm cần kiểm chứng", 140],
											] as const
										).map(([key, label, max]) => (
											<label
												className={
													key === "narration" ? styles.wide : undefined
												}
												key={key}
											>
												{label}
												<textarea
													maxLength={max}
													value={s[key] ?? ""}
													onChange={(e) => edit(i, { [key]: e.target.value })}
												/>
											</label>
										))}
										<label>
											Giây{" "}
											<input
												type="number"
												min="1"
												max="60"
												value={s.seconds}
												onChange={(e) => edit(i, { seconds: +e.target.value })}
											/>
										</label>
										<label>
											<input
												type="checkbox"
												checked={s.verify}
												onChange={(e) => edit(i, { verify: e.target.checked })}
											/>{" "}
											Cần nguồn
										</label>
										<label>
											Nguồn kiểm chứng
											<input
												value={s.evidence}
												maxLength={500}
												onChange={(e) => edit(i, { evidence: e.target.value })}
											/>
										</label>
										<button
											type="button"
											disabled={!canWrite("shot")}
											onClick={() => run(() => generate("shot", i))}
										>
											Viết lại hình và chuyển động
										</button>
										<label>
											Ảnh gốc · tối đa 4
											<input
												type="file"
												accept="image/jpeg,image/png,image/webp"
												disabled={s.images.length >= 4}
												onChange={(e) => {
													const file = e.target.files?.[0];
													e.target.value = "";
													if (file) run(() => attach(i, file));
												}}
											/>
										</label>
										<select
											aria-label="Dùng lại ảnh"
											value=""
											disabled={s.images.length >= 4}
											onChange={(e) => {
												const id = e.target.value;
												if (id)
													edit(i, { images: [...s.images, id], chosen: id });
											}}
										>
											<option value="">Dùng lại ảnh…</option>
											{gallery
												.filter((id) => !s.images.includes(id))
												.map((id) => (
													<option key={id} value={id}>
														{id.slice(0, 8)}
													</option>
												))}
										</select>
										{s.chosen && (
											<label>
												Vị trí cắt dọc
												<input
													type="range"
													value={s.crop}
													onChange={(e) => edit(i, { crop: +e.target.value })}
												/>
											</label>
										)}
									</fieldset>
									<div className={styles.bar}>
										{s.images.map((id) => (
											<div key={id}>
												{urls[id] ? (
													<a href={urls[id]} download={id}>
														<span
															className={styles.preview}
															style={{
																backgroundImage: "url(" + urls[id] + ")",
																backgroundPosition:
																	s.crop + "% " + s.crop + "%",
															}}
														/>
													</a>
												) : (
													<button
														type="button"
														onClick={() =>
															run(async () => {
																await load(id);
																tell("");
															})
														}
													>
														Xem ảnh
													</button>
												)}
												<button
													type="button"
													disabled={frozen}
													onClick={() => edit(i, { chosen: id })}
												>
													{s.chosen === id ? "✓ " : ""}
													{id.slice(0, 8)}
												</button>
												<button
													type="button"
													disabled={frozen}
													onClick={() =>
														edit(i, {
															images: s.images.filter((x) => x !== id),
															chosen: s.chosen === id ? undefined : s.chosen,
														})
													}
												>
													Gỡ
												</button>
											</div>
										))}
									</div>
									{s.origin && (
										<details>
											<summary>{s.origin.skill.model} · Prompt đã gửi</summary>
											<pre>{s.origin.system + "\n" + s.origin.input}</pre>
										</details>
									)}
								</details>
							);
						})}
					</div>
					<button
						type="button"
						className="secondary"
						disabled={shots.length >= 18}
						onClick={() => change({ shots: [...shots, empty()] })}
					>
						Thêm cảnh
					</button>
					{b.publication && (
						<details>
							<summary>
								Gợi ý đăng bài từ bản AI · Kiểm tra trước khi dùng
							</summary>
							<ol>
								{b.publication.titles.map((t) => (
									<li key={t}>{t}</li>
								))}
							</ol>
							{(
								[
									["tiktok", "TikTok"],
									["facebook", "Facebook"],
									["youtube", "YouTube Shorts"],
									["pinned", "Bình luận ghim"],
									["thumbnail", "Prompt ảnh bìa"],
								] as const
							).map(([k, label]) => (
								<section key={k}>
									<strong>{label}</strong>
									<pre>{b.publication?.[k]}</pre>
									<button
										type="button"
										onClick={() =>
											run(async () => {
												await navigator.clipboard.writeText(
													b.publication?.[k] ?? "",
												);
												tell("Đã sao chép " + label);
											})
										}
									>
										Sao chép {label}
									</button>
								</section>
							))}
						</details>
					)}
					{b.ideaOrigin && (
						<details>
							<summary>{b.ideaOrigin.skill.model} · Prompt định hướng</summary>
							<pre>{b.ideaOrigin.system + "\n" + b.ideaOrigin.input}</pre>
						</details>
					)}
					{past?.board && (
						<details open>
							<summary>
								Bản {past.revision} · {past.board.topic}
							</summary>
							<pre>{JSON.stringify(past.board, null, 2)}</pre>
						</details>
					)}
					<small>
						{dirty ? "Chưa lưu · " : ""}
						{rev ? "Bản " + rev + " · " : ""}Dựng video cần 6 cảnh đã duyệt, mỗi
						cảnh 10 giây.
					</small>
					<div className={styles.footer}>
						<button type="button" onClick={() => run(() => save(b))}>
							Lưu phân cảnh
						</button>
						<select
							aria-label="So sánh bản"
							value={past?.revision ?? 0}
							onChange={(e) => {
								const v = e.target.value;
								if (v === "0") compare(undefined);
								else
									run(async () => {
										compare(
											BoardView.parse(
												await request(apiBase, path + "?revision=" + v),
											),
										);
										tell("");
									});
							}}
						>
							<option value="0">So sánh với…</option>
							{Array.from({ length: rev }, (_, i) => rev - i).map((v) => (
								<option key={v} value={v}>
									Bản {v}
								</option>
							))}
						</select>
						{past?.board && (
							<button
								type="button"
								onClick={() => {
									if (
										past.board &&
										confirm("Khôi phục thành bản mới và thay nháp hiện tại?")
									)
										run(() => save(past.board as Storyboard));
								}}
							>
								Khôi phục bản {past.revision}
							</button>
						)}
						<button
							type="button"
							disabled={dirty || !ready}
							onClick={() => {
								if (
									confirm(
										"Thay nháp dựng bằng 6 cảnh? Ảnh và giọng không còn khớp sẽ được bỏ khỏi nháp. Bản dựng đã lưu vẫn được giữ.",
									)
								)
									run(async () => {
										await transfer(b);
										tell(
											"Đã chuyển sang nháp dựng. Lưu chỉ dẫn, bổ sung tài nguyên rồi lưu 6 cảnh.",
										);
									});
							}}
						>
							Chuyển sang dựng
						</button>
					</div>
				</fieldset>
			</div>
		</section>
	);
}
