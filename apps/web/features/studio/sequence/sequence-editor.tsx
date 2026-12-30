import {
	BoardView,
	BoardVoice,
	BoardVoiceRef,
	curiousCast,
	directTopic,
	divideText,
	estimateMs,
	imageDirection,
	materialize,
	productionBrief,
	Sequence,
	SequenceManifest,
	type SequenceShot,
	SeriesLibrary,
	type SeriesProfile,
	SpeechRoute,
	type Storyboard,
	type StudioResult,
	sequenceFrames,
	sequenceInput,
	sequenceLimit,
	sequenceSystem,
	seriesBrief,
	speechProvider,
	studioTopic,
	topicRequest,
	words,
} from "@ns/contracts";
import { useEffect, useRef, useState } from "react";
import { errorStatus, request } from "../../../lib/api";
import { shotVoice, wav } from "../media/studio-media";
import { CuriousPanel, curiousProfile } from "./curious-panel";
import { portraitFor } from "./image-queue";
import css from "./sequence.module.css";
import { assetUrl, SequenceExport } from "./sequence-export";
import { Frame, SequenceGallery } from "./sequence-gallery";
import { CastEditor, ShotCast } from "./series-cast";
import { dewExample, usesTep } from "./tep-library";
import { useEditorial } from "./use-editorial";

function clock(ms: number) {
	return (
		Math.floor(ms / 60000) +
		":" +
		((ms % 60000) / 1000).toFixed(1).padStart(4, "0")
	);
}
type Props = {
	setTopic: (topic: string) => void;
	planPath: string;
	persist: (plan: Sequence, expected: number) => Promise<number>;
	apiBase: string;
	path: string;
	board: Storyboard;
	sourceText: string;
	locked: boolean;
	dirty: boolean;
	note: string;
	revision: number;
	change: (plan: Sequence) => void;
	save: () => void;
	run: (fn: () => Promise<void>) => Promise<void>;
	canWrite: boolean;
	resolveModel: () => Promise<string>;
	submit: (cmd: object) => Promise<StudioResult>;
};
export function SequenceEditor({
	setTopic,
	planPath,
	persist,
	apiBase,
	path,
	board,
	sourceText,
	locked,
	change,
	dirty,
	note,
	revision,
	save,
	run,
	canWrite,
	resolveModel,
	submit,
}: Props) {
	const editorial = useEditorial(apiBase, path, revision);
	const canDraft =
		editorial.online !== undefined && (canWrite || editorial.online);
	const [fromTopic, chooseTopic] = useState(
		(!board.sequence ||
			(!board.sequence.source && !board.sequence.shots.length)) &&
			!board.shots.some((s) => s.narration.trim()) &&
			sourceText.length <= 500,
	);
	useEffect(() => {
		if (
			!dirty &&
			editorial.retryTopic &&
			editorial.retryTopic === board.topic.trim() &&
			!board.sequence?.shots.length
		)
			chooseTopic(true);
	}, [editorial.retryTopic, board.topic, board.sequence?.shots.length, dirty]);
	const [reading, showText] = useState(false);
	const seriesBox = useRef<HTMLDetailsElement>(null);
	const [review, showImages] = useState(false);
	const [selected, select] = useState(0);
	const [playing, play] = useState(false);
	const [progress, report] = useState("");
	const [error, fail] = useState("");
	const stop = useRef(false);
	const rewrite = useRef<HTMLDialogElement>(null);
	const list = useRef<HTMLDivElement>(null);
	useEffect(() => {
		if (playing) {
			const target = list.current?.children[selected]?.querySelector("button");
			if (target && list.current)
				list.current.scrollTop +=
					target.getBoundingClientRect().top -
					list.current.getBoundingClientRect().top -
					64;
		}
	}, [playing, selected]);
	useEffect(
		() => () => {
			stop.current = true;
		},
		[],
	);
	const [profiles, setProfiles] = useState<SeriesProfile[]>([]);
	const [unavailable, setUnavailable] = useState(false);
	useEffect(() => {
		const ctrl = new AbortController();
		request(apiBase, path + "/series", { signal: ctrl.signal })
			.then((raw) => {
				setProfiles(SeriesLibrary.parse(raw));
				setUnavailable(false);
			})
			.catch(() => {
				if (!ctrl.signal.aborted) setUnavailable(true);
			});
		return () => ctrl.abort();
	}, [apiBase, path]);
	const rules = board.skills.production;
	const packId = rules?.packId;
	const instruction = board.skills.story.instruction;
	const preview = studioTopic(packId, board.topic, instruction);
	const knowledge = preview.route.formatId === "knowledge@1";
	const plan: Sequence = board.sequence ?? {
		source:
			board.shots
				.map((s) => s.narration.trim())
				.filter(Boolean)
				.join(" ") || sourceText,
		pace: rules?.pace ?? 4,
		shots: [],
	};
	const { source, pace, shots } = plan;
	const reviewLabel =
		plan.draftReview &&
		{
			NO_SUPPORT: "Cần kiểm tra kết luận",
			CONFLICT: "Các nguồn còn mâu thuẫn",
			DEPENDENT: "Cần thêm nguồn độc lập",
			CITATIONS: "Cần kiểm tra trích dẫn",
			UNCHANGED: "Cần xem lại nội dung",
			HOOK: "Cần xem lại câu mở",
			SCRIPT: "Cần xem lại kịch bản",
		}[plan.draftReview.reason];
	const profile = plan.series ?? { name: "", cast: "", setting: "", look: "" };
	const direction = (i: number) =>
		imageDirection(plan, i, board.style, board.continuity, rules);
	const frames = sequenceFrames(shots);
	const last = frames.at(-1);
	const index = Math.max(0, Math.min(selected, shots.length - 1));
	const shot = shots[index];
	const total = words(source).length;
	const done = shots.reduce((sum, s) => sum + words(s.narration).length, 0);
	const complete = total > 0 && total === done;
	const disabled = playing || locked;
	const approved = shots.filter((s) => s.image?.approved).length;
	const made = shots.filter((s) => s.image).length;
	const counts = new Map<number, number>();
	for (const f of frames)
		counts.set(f.sceneNo, (counts.get(f.sceneNo) ?? 0) + 1);
	const pending = shots.findIndex((s) => !s.image?.approved);
	const track = useRef<HTMLDivElement>(null);
	useEffect(() => {
		const node = shots.length ? track.current?.children[index] : null;
		if (node && track.current)
			track.current.scrollLeft =
				node.getBoundingClientRect().left -
				track.current.getBoundingClientRect().left +
				track.current.scrollLeft -
				track.current.clientWidth / 2 +
				node.clientWidth / 2;
	}, [index, shots.length]);
	useEffect(() => {
		if (!playing || !shot) return;
		function advance() {
			if (index + 1 === shots.length) play(false);
			else select(index + 1);
		}
		if (!shot.voiceDigest) {
			const id = setTimeout(advance, shot.durationMs);
			return () => clearTimeout(id);
		}
		const controller = new AbortController();
		const audio = new Audio();
		let url = "";
		function failed() {
			if (controller.signal.aborted) return;
			play(false);
			fail("Không phát được bản thu. Hãy kiểm tra kết nối hoặc thay bản thu.");
		}
		audio.onended = advance;
		audio.onerror = failed;
		request(
			apiBase,
			path + "/voice/" + shot.voiceDigest,
			{ signal: controller.signal },
			30000,
		)
			.then((raw) => {
				if (controller.signal.aborted) return;
				const { data } = BoardVoice.parse(raw);
				url = wav([data], atob(data).length);
				audio.src = url;
				return audio.play();
			})
			.catch(failed);
		return () => {
			controller.abort();
			audio.onended = null;
			audio.onerror = null;
			audio.pause();
			if (url) URL.revokeObjectURL(url);
		};
	}, [index, shot, playing, shots.length, apiBase, path]);
	const picker = useRef<HTMLInputElement>(null);
	async function attach(file: File) {
		fail("");
		let data: string;
		try {
			data = await shotVoice(file);
		} catch (e) {
			fail(
				e instanceof Error && !(e instanceof DOMException)
					? e.message
					: "Không đọc được âm thanh. Hãy thử MP3 hoặc WAV.",
			);
			return;
		}
		const ref = BoardVoiceRef.parse(
			await request(
				apiBase,
				path + "/voice",
				{
					method: "POST",
					headers: { "Content-Type": "application/json", "X-NextSocial": "1" },
					body: JSON.stringify({ data }),
				},
				30000,
			),
		);
		edit({ voiceDigest: ref.digest, durationMs: ref.durationMs });
	}
	function update(next: Sequence) {
		const ids = new Set(next.series?.characters?.map((c) => c.id));
		next = {
			...next,
			shots: next.shots.map((row) => {
				if (
					!row.characters?.length ||
					row.characters.every((id) => ids.has(id))
				)
					return row;
				const remaining = row.characters.filter((id) => ids.has(id));
				return { ...row, characters: remaining.length ? remaining : undefined };
			}),
		};

		const original = new Map(shots.map((s) => [s.id, s.narration]));
		next = {
			...next,
			shots: next.shots.map((s) =>
				s.voiceDigest && original.get(s.id) !== s.narration
					? {
							...s,
							voiceDigest: undefined,
							durationMs: estimateMs(s.narration),
						}
					: s,
			),
		};
		if (!Sequence.safeParse(next).success) {
			fail("Kiểm tra độ dài lời kể, thời lượng và số shot.");
			return;
		}
		fail("");
		const byId = new Map(shots.map((row, i) => [row.id, i]));
		change({
			...next,
			shots: next.shots.map((row, i) => {
				const old = byId.get(row.id);
				if (!row.image?.approved || old === undefined) return row;
				if (
					row.narration === shots[old].narration &&
					portraitFor(next, i) === portraitFor(plan, old) &&
					direction(old) ===
						imageDirection(next, i, board.style, board.continuity, rules)
				)
					return row;
				return { ...row, image: { ...row.image, approved: false } };
			}),
		});
	}
	function reset() {
		if (
			shots.length &&
			!confirm("Thay phân cảnh trong nháp? Bản đã lưu vẫn còn trong lịch sử.")
		)
			return;
		update({
			...plan,
			shots: [],
		});
		select(0);
	}
	function split() {
		try {
			const parts = divideText(source, pace).map((row) => ({
				...row,
				...curiousCast(plan.series, row.narration),
			}));
			update({ ...plan, shots: parts });
			select(0);
		} catch (e) {
			fail(e instanceof Error ? e.message : "Không thể chia đoạn.");
		}
	}
	function edit(patch: Partial<SequenceShot>) {
		update({
			...plan,
			shots: shots.map((s, i) => (i === index ? { ...s, ...patch } : s)),
		});
	}
	function separate() {
		const pieces = words(shot.narration),
			at = Math.ceil(pieces.length / 2);
		const left = pieces.slice(0, at).join(" "),
			right = pieces.slice(at).join(" ");
		const rows = shots.slice();
		rows.splice(
			index,
			1,
			{ ...shot, narration: left, durationMs: estimateMs(left) },
			{
				...shot,
				id: crypto.randomUUID(),
				narration: right,
				image: undefined,
				durationMs: estimateMs(right),
				visual: "",
				motion: "",
			},
		);
		update({ ...plan, shots: rows });
	}
	function merge() {
		const next = shots[index + 1];
		if (
			(shot.voiceDigest ||
				next.voiceDigest ||
				next.image ||
				next.visual ||
				next.motion ||
				next.scene !== shot.scene ||
				next.chapter !== shot.chapter) &&
			!confirm(
				"Gộp lời đọc, bỏ bản thu nếu có, chỉ giữ ảnh, chỉ dẫn hình và tên cảnh của shot đầu?",
			)
		)
			return;
		const rows = shots.slice();
		rows.splice(index, 2, {
			...shot,
			narration: shot.narration + " " + next.narration,
			durationMs: shot.durationMs + next.durationMs,
		});
		update({ ...plan, shots: rows });
	}
	const missingVoices = shots.filter((s) => !s.voiceDigest);
	async function narrate(targets: SequenceShot[]) {
		if (!targets.length) return;
		let route: SpeechRoute;
		try {
			const settings = SpeechRoute.parse(
				await request(apiBase, path + "/speech"),
			);
			route = {
				...settings,
				provider: speechProvider(rules?.voiceId, settings.provider),
			};
		} catch {
			fail("Không xác định được nhà cung cấp giọng đọc. Hãy tải lại dự án.");
			return;
		}
		const useKey = route.provider === "vieneu" && route.vieNeuKey === true;
		const name = route.provider === "vieneu" ? "VieNeu" : "ElevenLabs";
		if (
			!targets.length ||
			!confirm(
				(rules?.voiceId ? "Dùng giọng riêng của mẫu. " : "") +
					"Gửi lời đọc của " +
					targets.length +
					" shot (" +
					targets.reduce((n, s) => n + s.narration.length, 0) +
					" ký tự) đến " +
					name +
					(useKey
						? "? Xác nhận dùng token từ khóa API VieNeu cho lượt này. VieNeu có thể trừ token của gói trả phí."
						: "? Dùng hạn mức miễn phí và tự lưu phân cảnh sau mỗi lượt.") +
					(targets.some((s) => s.voiceDigest)
						? " Bản thu hiện tại sẽ được thay thế."
						: ""),
			)
		)
			return;
		stop.current = false;
		fail("");
		let draft = plan;
		let rev = revision;
		async function current(target: SequenceShot) {
			const view = BoardView.parse(await request(apiBase, path));
			const row = view.board?.sequence?.shots.find((s) => s.id === target.id);
			if (
				view.revision !== rev ||
				!row ||
				row.narration !== target.narration ||
				row.voiceDigest !== target.voiceDigest
			) {
				fail(
					"Lời kể hoặc phân cảnh đã thay đổi. Đã dừng tạo giọng, hãy tải lại dự án.",
				);
				return false;
			}
			return true;
		}
		try {
			if (dirty) rev = await persist(draft, rev);
			for (const [i, target] of targets.entries()) {
				if (stop.current) break;
				if (!(await current(target)) || stop.current) break;
				report("Đang tạo giọng · " + (i + 1) + "/" + targets.length);
				const ref = BoardVoiceRef.parse(
					await request(
						apiBase,
						path + "/speech",
						{
							method: "POST",
							headers: {
								"Content-Type": "application/json",
								"X-NextSocial": "1",
							},
							body: JSON.stringify({
								runId: crypto.randomUUID(),
								text: target.narration,
								route,
								confirmVieNeuTokens: useKey ? true : undefined,
								skill: rules?.voiceId ? board.skills.source : undefined,
								consent: true,
							}),
						},
						85000,
					),
				);
				if (!(await current(target))) break;
				draft = {
					...draft,
					shots: draft.shots.map((s) =>
						s.id === target.id
							? { ...s, voiceDigest: ref.digest, durationMs: ref.durationMs }
							: s,
					),
				};
				rev = await persist(draft, rev);
			}
		} catch (e) {
			fail(
				(
					{
						402: useKey
							? "Khóa VieNeu không đủ token. Kiểm tra số dư trong Cài đặt AI."
							: "Giọng này yêu cầu trả phí. Đổi giọng trong Video Skills hoặc Cài đặt AI sang giọng có sẵn.",
						403: useKey
							? "Kiểm tra quyền quản trị và khóa API VieNeu."
							: "Kiểm tra quyền và hạn mức miễn phí của " + name + ".",
						409: "Kiểm tra Cài đặt AI → Giọng đọc, phiên bản dự án và lượt đang chạy.",
						422: "Kiểm tra quyền Text to Speech, giọng đọc và độ dài lời kể.",
						429: useKey
							? "VieNeu đang giới hạn yêu cầu. Các bản thu đã lưu vẫn còn."
							: route.provider === "vieneu"
								? "Hạn mức VieNeu Free cá nhân hoặc dùng chung đã hết. Đã giữ các khung có giọng."
								: "Hết hạn mức giọng đọc. Các shot đã lưu vẫn được giữ.",
					} as Record<number, string>
				)[errorStatus(e)] ??
					"Không tạo được giọng. Kiểm tra kết nối trước khi thử lại.",
			);
		} finally {
			report("");
		}
	}
	function briefFor(topic: string) {
		return {
			topic: topic.trim(),
			audience: board.audience.trim() || undefined,
			goal: board.goal.trim() || undefined,
			mustCover: board.mustCover?.trim() || undefined,
			facts: board.facts?.trim() || undefined,
			pace,
			style: board.style,
			series: seriesBrief(plan.series),
			direction: board.skills.shot.instruction,
			production: productionBrief(rules),
		};
	}
	async function writeTopic(topic = board.topic, resume = false) {
		if (editorial.online || resume) {
			const pending = resume ? editorial.pending : undefined;
			if (resume && !pending?.runId) return;
			const brief = briefFor(pending?.topic ?? topic);
			const requestPlan = topicRequest(packId, instruction, brief);
			const submit = !pending || pending.state === "PAUSED";
			if (
				submit &&
				!confirm(
					"Lưu bản nháp và dùng hạn mức Codex + Antigravity? Studio tra từ khóa qua Wikipedia, Crossref, Europe PMC và NASA khi phù hợp. AI nhận đề bài, hồ sơ series, hướng dẫn và trích đoạn. Tối đa 2 lượt viết và 2 lượt phản biện. Nếu chưa đủ căn cứ, Studio lưu bản nháp để bạn kiểm tra. Không tạo ảnh hay đăng bài.",
				)
			)
				return;
			fail("");
			const expected = resume ? revision : await persist(plan, revision);
			const output = await editorial.write(
				{
					runId: pending?.runId ?? crypto.randomUUID(),
					revision: expected,
					research: "multi@1",
					consent: true,
					packId,
					skillRef: board.skills.source,
					instruction,
					brief,
				},
				resume,
			);
			if (!output) return;
			const next = directTopic(
				plan,
				output.output,
				requestPlan.route,
				output.sources,
				output.direction,
			);
			if (output.draftReview) next.draftReview = output.draftReview;
			await persist(next, expected);
			select(0);
			showImages(false);
			showText(true);
			chooseTopic(false);
			return;
		}

		const model = await resolveModel();
		if (!model.includes(":")) throw Error("Chưa có AI phù hợp.");
		if (topic.trim().length < 2 || topic.trim().length > 2000)
			throw Error("Chủ đề cần từ 2 đến 2.000 ký tự.");
		const requestPlan = topicRequest(packId, instruction, briefFor(topic));
		const text = requestPlan.text;
		if (
			!confirm(
				"Gửi chủ đề, người xem, mục tiêu, dữ kiện, yêu cầu nội dung, phong cách, hồ sơ series và chỉ dẫn mẫu đến " +
					model +
					" để chọn câu mở, viết lời và chia cảnh trong một lượt? Chưa tạo ảnh, giọng hay video.",
			)
		)
			return;
		fail("");
		const result = await submit({
			task: "creative",
			mode: "topic",
			skillRef: board.skills.source,
			packId,
			model,
			instruction: board.skills.story.instruction,
			text,
			runId: crypto.randomUUID(),
			consent: true,
			count: 6,
		});
		if (result.task === "error" && result.reason === "UNAVAILABLE")
			throw Error(
				model +
					" tạm thời không phản hồi. Chủ đề vẫn được giữ. Bấm viết lại để Studio tìm model khả dụng và xác nhận trước khi gửi.",
			);
		if (
			result.task !== "creative" ||
			result.output.mode !== "topic" ||
			result.model !== model
		)
			throw Error(
				result.task === "error" && result.reason === "WAITING_QUOTA"
					? "Đã hết hạn mức AI."
					: "AI chưa trả đủ cảnh và góc máy. Chủ đề vẫn được giữ, hãy thử lại.",
			);
		const next = directTopic(plan, result.output, requestPlan.route);
		select(0);
		showImages(false);
		showText(false);
		chooseTopic(false);
		change(next);
	}
	async function generate() {
		stop.current = false;
		const model = await resolveModel();
		if (stop.current) return;
		if (!model.includes(":")) throw Error("Chưa có AI phù hợp.");
		const max = Math.max(1, Math.ceil((total - done - 120) / 80) + 1);
		if (
			!window.confirm(
				"Gửi quy tắc hình ảnh và chuyển động, chỉ dẫn phân cảnh, lời kể còn lại, hồ sơ series (nếu có), phong cách, mô tả nhất quán và shot nối tiếp đến " +
					model +
					" để phân cảnh? Tối đa " +
					max +
					" lượt theo hạn mức đã cấu hình. Không tạo ảnh hoặc video.",
			)
		)
			return;
		stop.current = false;
		let draft = plan;
		let count = done;
		fail("");
		try {
			for (
				let part = 1;
				part <= max && count < total && !stop.current;
				part++
			) {
				report("Đang phân cảnh · " + count + "/" + total + " từ");
				const text = sequenceInput(
					draft,
					board.style,
					board.continuity ?? "",
					rules,
				);
				const result = await submit({
					task: "creative",
					mode: "sequence",
					packId,
					skillRef: board.skills.source,
					model,
					instruction: board.skills.shot.instruction,
					text,
					runId: crypto.randomUUID(),
					consent: true,
					count: Math.min(
						12,
						Math.max(
							3,
							Math.round(Math.min(120, total - count) / (pace * 3.5)),
						),
					),
				});
				if (stop.current) break;
				if (
					result.task !== "creative" ||
					result.model !== model ||
					result.output.mode !== "sequence"
				)
					throw Error(
						result.task === "error"
							? "Đã dừng · " + result.reason
							: "Sai loại kết quả.",
					);
				const added = materialize(text, result.output);
				if (draft.shots.length + added.length > sequenceLimit)
					throw Error(
						"Vượt giới hạn " +
							sequenceLimit +
							" shot. Chia lời kể thành các phần nhỏ hơn.",
					);
				const next = Sequence.parse({
					...draft,
					shots: [...draft.shots, ...added],
				});
				select(draft.shots.length);
				draft = next;
				change(next);
				count += added.reduce((n, s) => n + words(s.narration).length, 0);
			}
		} finally {
			report("");
		}
	}
	async function getManifest() {
		const manifest = SequenceManifest.parse(
			await request(apiBase, path + "/manifest/" + revision),
		);
		const url = URL.createObjectURL(
			new Blob([JSON.stringify(manifest, null, 2)], {
				type: "application/json",
			}),
		);
		const a = document.createElement("a");
		a.download = "nextsocial-shots-v" + revision + ".json";
		a.href = url;
		a.click();
		setTimeout(() => URL.revokeObjectURL(url), 1000);
	}
	function download() {
		const url = URL.createObjectURL(
			new Blob(
				[
					JSON.stringify(
						{
							version: 2,
							series: plan.series,
							draftReview: plan.draftReview,
							complete,
							durationMs: last?.endMs,
							shots: frames.map((frame, i) => ({
								...frame,
								imagePrompt: direction(i),
							})),
						},
						null,
						2,
					),
				],
				{ type: "application/json" },
			),
		);
		const a = document.createElement("a");
		a.href = url;
		a.download = "nextsocial-timeline.json";
		a.click();
		setTimeout(() => URL.revokeObjectURL(url), 1000);
	}
	return (
		<div data-sequence="true" className={css.editor}>
			<div className={css.row}>
				<h2>
					{!shot
						? "1 · Nội dung video"
						: review
							? "3 · Ảnh và video"
							: "2 · Duyệt phân cảnh"}
				</h2>
				<small>
					{dirty ? "Chưa lưu" : revision ? "Bản " + revision : "Bản nháp"}
				</small>
			</div>
			{editorial.message && (!dirty || editorial.active) && (
				<div className={css.row} role="status">
					<span>{editorial.message}</span>
					{editorial.active ? (
						<button
							type="button"
							className="secondary"
							onClick={() =>
								editorial
									.pause()
									.catch(() => fail("Không gửi được yêu cầu dừng."))
							}
						>
							Dừng sau lượt này
						</button>
					) : (
						editorial.pending && (
							<button
								type="button"
								disabled={
									disabled ||
									(!editorial.online && editorial.pending.state === "PAUSED")
								}
								onClick={() => run(() => writeTopic(board.topic, true))}
							>
								{editorial.pending.state === "SUCCEEDED"
									? "Nhận kịch bản"
									: editorial.pending.state === "DRAFT"
										? "Nhận bản nháp"
										: "Tiếp tục"}
							</button>
						)
					)}
				</div>
			)}
			{(plan.draftReview || !!plan.references?.length) && (
				<details>
					<summary>
						{reviewLabel ? `Bản nháp · ${reviewLabel}` : "Nguồn đã đối chiếu"}
					</summary>
					{plan.draftReview?.focus && (
						<p>Câu cần xem lại trong bản gốc “{plan.draftReview.focus}”</p>
					)}
					{reviewLabel && !!plan.references?.length && (
						<small>Tài liệu tham khảo</small>
					)}
					{plan.references?.map((doc) => (
						<p key={doc.url}>
							<a href={doc.url} target="_blank" rel="noreferrer">
								{doc.title}
							</a>
						</p>
					))}
				</details>
			)}
			{shot && (
				<div className={css.switcher}>
					<button
						type="button"
						aria-pressed={!review}
						disabled={disabled}
						onClick={() => showImages(false)}
					>
						Kịch bản chi tiết
					</button>
					<button
						type="button"
						aria-pressed={review}
						disabled={disabled}
						onClick={() => showImages(true)}
					>
						Ảnh phân cảnh · {shots.filter((s) => s.image).length}/{shots.length}
					</button>
				</div>
			)}
			{shots.length === 1 &&
				complete &&
				source.trim().length >= 2 &&
				source.trim().length <= 500 && (
					<div className={css.row}>
						<small>
							Hiện chỉ có một khung hình. AI có thể viết thêm lời kể và chia
							thành nhiều cảnh.
						</small>
						<button
							type="button"
							disabled={!canDraft || disabled}
							onClick={() => {
								if (
									confirm(
										"Dùng lời hiện tại làm chủ đề? Khi AI trả kết quả hợp lệ, bản nháp một khung cùng ảnh và giọng sẽ được thay thế. Hãy lưu trước để giữ bản cũ.",
									)
								)
									void run(() => writeTopic(source));
							}}
						>
							Mở rộng thành nhiều cảnh
						</button>
					</div>
				)}
			<div className={shot ? css.desk : css.start}>
				{shot && (
					<aside className={css.guide}>
						<h3>Bước tiếp theo</h3>
						<p>
							{!shots.length
								? "Chọn hồ sơ series rồi nhập lời kể. AI có thể chia cảnh và viết chỉ dẫn hình."
								: !complete
									? "Lời kể còn thiếu " +
										(total - done) +
										" từ. Tiếp tục phân cảnh để hoàn tất."
									: !review
										? "Kiểm tra lời kể và nhịp hình trước khi tạo ảnh."
										: made < shots.length
											? usesTep(plan)
												? "Chọn clip 2D có sẵn trước. Chỉ dùng Flow cho các khung còn trống."
												: "Còn " +
													(shots.length - made) +
													" ảnh cần tạo. Bạn có thể thử một ảnh trước."
											: pending >= 0
												? "Xem từng khung và clip trước khi duyệt. Bạn có thể duyệt cả trang."
												: missingVoices.length
													? "Ảnh đã duyệt. Tạo giọng để căn thời lượng từng khung hoặc xuất video không lời."
													: "Đã căn hình theo giọng đọc. Bạn có thể xuất MP4."}
						</p>
						{review && complete && pending < 0 && missingVoices.length > 0 && (
							<button
								type="button"
								disabled={disabled}
								onClick={() => run(() => narrate(missingVoices))}
							>
								Tạo giọng và căn {missingVoices.length} khung
							</button>
						)}
						{(profile.name || profile.look || board.style) && (
							<div>
								<small>Phong cách tập này</small>
								<strong>{profile.name || profile.look || board.style}</strong>
							</div>
						)}
						{shot && (
							<>
								<div>
									<small>Ảnh đã duyệt</small>
									<b>
										{approved} / {shots.length}
									</b>
									<progress value={approved} max={shots.length} />
								</div>
								{review && pending >= 0 && (
									<button
										type="button"
										className="secondary"
										disabled={disabled}
										onClick={() => select(pending)}
									>
										Tới ảnh chưa duyệt
									</button>
								)}
								{!review && complete && (
									<button
										type="button"
										disabled={disabled}
										onClick={() => showImages(true)}
									>
										Duyệt và tạo ảnh →
									</button>
								)}
								{review && complete && pending === -1 && (
									<>
										{!dirty && revision > 0 && (
											<SequenceExport
												key={path + revision}
												apiBase={apiBase}
												path={path + "/render/" + revision}
												shots={shots}
												disabled={disabled}
											/>
										)}
										<button
											type="button"
											disabled={disabled || dirty || !revision}
											onClick={() => run(getManifest)}
										>
											Tải danh sách cảnh đã duyệt
										</button>
										<small>
											{dirty
												? "Lưu phân cảnh trước khi tải."
												: "JSON gồm ID ảnh và thời gian dự kiến của bản đã lưu."}
										</small>
									</>
								)}
								{review && (
									<button
										type="button"
										disabled={disabled}
										className="secondary"
										onClick={download}
									>
										Tải timeline JSON
									</button>
								)}
							</>
						)}
					</aside>
				)}
				<div className={css.canvas}>
					{!review && (
						<>
							{!shot && (
								<div className={css.switcher}>
									<button
										type="button"
										disabled={disabled}
										aria-pressed={fromTopic}
										onClick={() => chooseTopic(true)}
									>
										Từ chủ đề
									</button>
									<button
										type="button"
										disabled={disabled}
										aria-pressed={!fromTopic}
										onClick={() => chooseTopic(false)}
									>
										Đã có kịch bản
									</button>
								</div>
							)}
							{!shot && !profile.name && !profile.characters?.length && (
								<button
									type="button"
									className="secondary"
									disabled={disabled}
									onClick={() => {
										if (
											Object.values(profile).some(Boolean) &&
											!confirm("Thay hồ sơ trong bản nháp?")
										)
											return;
										update({ ...plan, series: curiousProfile() });
										if (seriesBox.current) seriesBox.current.open = true;
									}}
								>
									Hoạt hình 2D · Nhân vật khám phá
								</button>
							)}
							{!shot && fromTopic && (
								<div className={css.brief}>
									<label>
										Chủ đề video
										<textarea
											rows={3}
											maxLength={500}
											disabled={disabled}
											value={board.topic}
											placeholder="Ví dụ, vì sao nhiều người cùng nhớ sai một chi tiết?"
											onChange={(e) => setTopic(e.target.value)}
										/>
									</label>
									<small>
										{editorial.online
											? "AI tìm nguồn, viết và phản biện trước khi chia cảnh."
											: "AI viết lời kể và chia cảnh theo nội dung. Mỗi cảnh có thể có nhiều góc máy, mỗi góc là một ảnh riêng."}
									</small>
									<button
										type="button"
										disabled={
											disabled ||
											!canDraft ||
											board.topic.trim().length < 2 ||
											(!!editorial.pending && !dirty)
										}
										onClick={() => run(writeTopic)}
									>
										Viết kịch bản và chia cảnh
									</button>
									{editorial.online === false &&
										!canDraft &&
										!editorial.pending && (
											<small>
												Chưa có model viết kịch bản khả dụng. Vào Cài đặt AI và
												bấm Kiểm tra kết nối nếu đã qua 24 giờ, hoặc chọn Đã có
												kịch bản.
											</small>
										)}
								</div>
							)}
							<details ref={seriesBox} className={css.series}>
								<summary>
									Hồ sơ series ·{" "}
									{profile.name.trim() || "Chọn phong cách và nhân vật"}
								</summary>
								<fieldset disabled={disabled}>
									<label>
										Dùng lại từ kênh
										<select
											value=""
											onChange={(e) => {
												const choice = e.target.value;
												if (!choice) return;
												if (
													Object.values(profile).some(Boolean) &&
													!confirm(
														"Thay hồ sơ trong nháp? Các mô tả hình đã viết sẽ giữ nguyên.",
													)
												)
													return;
												update({
													...plan,
													series:
														choice === "clear"
															? undefined
															: choice === "curious"
																? curiousProfile()
																: choice === "sample"
																	? {
																			name: "Chuyện sau giờ làm",
																			cast: "",
																			characters: [
																				{
																					id: crypto.randomUUID(),
																					name: "Minh",
																					appearance:
																						"29 tuổi, tóc đen ngắn rẽ trái, kính tròn bạc",
																					wardrobe:
																						"Áo thun xanh rêu, đồng hồ đen tay trái",
																				},
																			],
																			setting:
																				"Căn hộ nhỏ ở Hà Nội, cửa ra vào bên trái, bàn gỗ cạnh cửa sổ, đèn bàn màu hổ phách, cốc men xanh.",
																			look: "Phim đời thường, ánh sáng nguồn thật, tông ấm dịu, màu da tự nhiên, hạt phim mịn.",
																		}
																	: profiles[Number(choice)],
												});
											}}
										>
											<option value="">Chọn hồ sơ…</option>
											{profiles.map((p, i) => (
												<option key={p.name} value={i}>
													{p.name}
												</option>
											))}
											<option value="curious">
												Hoạt hình 2D · Nhân vật khám phá
											</option>
											<option value="sample">Mẫu · Chuyện sau giờ làm</option>
											<option value="clear">Bỏ hồ sơ khỏi tập này</option>
										</select>
									</label>
									{unavailable && (
										<small role="alert">
											Không tải được hồ sơ kênh. Bạn vẫn có thể nhập cho tập
											này.
										</small>
									)}
									{(
										[
											["name", "Tên series", 80],
											["look", "Phong cách hình ảnh", 240],
											["cast", "Mô tả nhân vật chung (tùy chọn)", 360],
											["setting", "Bối cảnh và đạo cụ cố định", 320],
										] as const
									).map(([key, label, limit]) => (
										<label key={key}>
											{label}
											<textarea
												rows={key === "name" ? 1 : 3}
												maxLength={limit}
												value={profile[key]}
												onChange={(e) =>
													update({
														...plan,
														series: { ...profile, [key]: e.target.value },
													})
												}
											/>
										</label>
									))}
									{profile.curious && (
										<CuriousPanel
											shots={shots}
											submit={submit}
											key={profile.characters?.[0]?.id ?? "empty"}
											apiBase={apiBase}
											path={path}
											planPath={planPath}
											profile={profile}
											change={(series) => update({ ...plan, series })}
											run={run}
											save={save}
											dirty={dirty}
										/>
									)}
									{!shot && usesTep(plan) && !editorial.retryTopic && (
										<button
											type="button"
											className="secondary"
											onClick={() => {
												if (
													!confirm(
														"Nạp 10 cảnh mẫu về cốc nước đá vào bản nháp? Lời kể đang nhập sẽ được thay thế. Chưa tạo giọng hay gửi sang Flow.",
													)
												)
													return;
												update(dewExample(plan));
												select(0);
												showImages(true);
											}}
										>
											Thử 10 cảnh 2D · Cốc nước đá
										</button>
									)}
									<CastEditor
										profile={profile}
										change={(series) => update({ ...plan, series })}
									/>
									<small>
										Đặt tên rồi lưu phân cảnh để dùng lại trên kênh. Cùng tên sẽ
										dùng bản lưu mới nhất. Đổi hồ sơ không viết lại mô tả cũ.
									</small>
								</fieldset>
							</details>
							{(!fromTopic || shot) && (
								<>
									{" "}
									{!shots.length ? (
										<>
											<label>
												Lời kể đầy đủ
												<textarea
													rows={7}
													maxLength={50000}
													disabled={disabled}
													value={source}
													placeholder="Dán câu chuyện. Cách một dòng trống để bắt đầu chương mới khi chia nhanh."
													onChange={(e) =>
														update({ ...plan, source: e.target.value })
													}
												/>
											</label>
											<div className={css.row}>
												<label>
													Nhịp hình
													<select
														value={pace}
														disabled={disabled}
														onChange={(e) =>
															update({ ...plan, pace: Number(e.target.value) })
														}
													>
														<option value={2}>Nhanh · 2 giây</option>
														<option value={4}>Kể chuyện · 4 giây</option>
														<option value={6}>Chậm · 6 giây</option>
														<option value={8}>Thư thả · 8 giây</option>
													</select>
												</label>
												<button
													type="button"
													disabled={disabled || !total}
													className="secondary"
													onClick={split}
												>
													Chia nhanh trên máy
												</button>
											</div>
											<small>
												Giữ nguyên lời kể. Nếu chỉ có vài từ, chọn Từ chủ đề để
												AI viết thêm nội dung.
											</small>
										</>
									) : (
										<div className={css.row}>
											<strong>
												{last?.chapterNo} chương · {last?.sceneNo} cảnh ·{" "}
												{shots.length} khung hình
											</strong>
											<strong>Ước tính {clock(last?.endMs ?? 0)}</strong>
											<button
												type="button"
												disabled={disabled}
												className="secondary"
												onClick={reset}
											>
												Chia lại từ lời kể
											</button>
											{knowledge &&
												shots.length > 1 &&
												board.topic.trim().length >= 2 && (
													<button
														type="button"
														className="secondary"
														disabled={disabled || !canDraft || dirty}
														onClick={() => {
															if (
																confirm(
																	"Viết lại từ chủ đề “" +
																		board.topic +
																		"”? Bản nháp mới sẽ thay lời và phân cảnh, không mang theo ảnh hay giọng cũ. Bản đã lưu vẫn được giữ.",
																)
															)
																void run(writeTopic);
														}}
													>
														Viết lại từ chủ đề
													</button>
												)}
										</div>
									)}
									<div className={css.row}>
										<small>
											{done}/{total} từ đã phân cảnh
										</small>
										{!complete && (
											<button
												type="button"
												disabled={
													!canWrite ||
													disabled ||
													!total ||
													shots.length >= sequenceLimit
												}
												onClick={() => run(generate)}
											>
												{shots.length
													? "Tiếp tục phân cảnh bằng AI"
													: "Phân cảnh bằng AI"}
											</button>
										)}
										<button
											type="button"
											disabled={disabled || !dirty}
											onClick={save}
										>
											Lưu phân cảnh
										</button>
										{missingVoices.length > 1 && (
											<button
												type="button"
												className="secondary"
												disabled={disabled}
												onClick={() => run(() => narrate(missingVoices))}
											>
												Tạo giọng cho {missingVoices.length} shot còn thiếu
											</button>
										)}
										{last && (
											<details>
												<summary>Xuất dữ liệu</summary>
												<button
													type="button"
													className="secondary"
													disabled={disabled}
													onClick={download}
												>
													Tải timeline JSON
												</button>
											</details>
										)}
									</div>
									{!complete && (
										<details>
											<summary>Dữ liệu gửi cho AI</summary>
											<p>{source}</p>
											<p>
												{board.style} {board.continuity}{" "}
												{[
													profile.name,
													profile.look,
													profile.cast,
													profile.setting,
													...(profile.characters ?? []).map((c) =>
														[c.name, c.appearance, c.wardrobe].join(", "),
													),
												]
													.filter(Boolean)
													.join(" · ")}
											</p>
											<p>
												{sequenceSystem(
													board.skills.shot.instruction,
													profile.curious,
												)}
											</p>
										</details>
									)}
								</>
							)}
							{!shot && fromTopic && (
								<details>
									<summary>Dữ liệu gửi cho AI</summary>
									<p>{preview.system}</p>
									<pre className={css.payload}>
										{JSON.stringify(briefFor(board.topic), null, 2)}
									</pre>
								</details>
							)}
						</>
					)}
					{progress && (
						<div role="status">
							{progress}{" "}
							<button
								type="button"
								onClick={() => {
									stop.current = true;
									report("Đã yêu cầu dừng, chờ lượt hiện tại kết thúc.");
								}}
							>
								Dừng
							</button>
						</div>
					)}
					{review && shot && (
						<SequenceGallery
							movement={rules?.motion}
							approvePage={(start) => {
								const rows = shots.slice(start, start + 8);
								const count = rows.filter(
									(s) => s.image && !s.image.approved,
								).length;
								if (
									!count ||
									!confirm(
										"Duyệt " +
											count +
											" ảnh trên trang này? Hãy lưu phân cảnh để giữ lựa chọn.",
									)
								)
									return;
								update({
									...plan,
									shots: shots.map((s, i) =>
										i >= start && i < start + 8 && s.image
											? { ...s, image: { ...s.image, approved: true } }
											: s,
									),
								});
							}}
							apiBase={apiBase}
							path={path}
							planPath={planPath}
							plan={plan}
							revision={revision}
							persist={persist}
							run={run}
							dirty={dirty}
							locked={disabled}
							index={index}
							select={select}
							direction={direction}
							save={save}
							edit={edit}
						/>
					)}
					{error && <p role="alert">{error}</p>}
					{note && <p role="status">{note}</p>}
					{!review && shot && (
						<div className={css.row}>
							<button
								type="button"
								className="secondary"
								disabled={disabled}
								onClick={() => showText(!reading)}
							>
								{reading ? "Theo từng cảnh" : "Đọc liền mạch"}
							</button>
						</div>
					)}
					{!review && shot && reading && (
						<p className={css.reading}>{source}</p>
					)}
					{!review && !reading && shot && (
						<div className={css.grid}>
							<div ref={list} className={css.list}>
								{frames.map((s, i) => (
									<div key={s.id}>
										{s.chapterStart && (
											<h3>
												{s.chapterNo} · {s.chapter}
											</h3>
										)}
										{s.sceneStart && (
											<strong>
												{s.scene} · {counts.get(s.sceneNo)} khung hình
											</strong>
										)}
										<button
											type="button"
											disabled={locked}
											aria-pressed={i === index}
											onClick={() => {
												play(false);
												select(i);
											}}
										>
											<small>
												{clock(s.startMs)} · Shot {i + 1}
											</small>
											{s.narration}
										</button>
									</div>
								))}
							</div>
							<div className={css.detail}>
								<div className={css.row}>
									<b>
										Shot {index + 1} / {shots.length}
									</b>
									<button
										type="button"
										disabled={locked}
										onClick={() => {
											if (!playing && index === shots.length - 1) select(0);
											play(!playing);
										}}
									>
										{playing ? "Tạm dừng" : "Xem nhịp lời kể"}
									</button>
								</div>
								<p className={css.line}>{shot.narration}</p>
								<button
									type="button"
									disabled={disabled}
									className="secondary"
									onClick={() => {
										rewrite.current?.querySelector("form")?.reset();
										rewrite.current?.showModal();
									}}
								>
									Sửa lời đọc
								</button>
								<dialog
									ref={rewrite}
									className={css.rewrite}
									aria-label="Sửa lời đọc"
								>
									<form
										method="dialog"
										onSubmit={(event) => {
											event.preventDefault();
											const text = String(
												new FormData(event.currentTarget).get("line"),
											).trim();
											if (!text) return;
											const tokens = Array.from(source.matchAll(/\S+/gu));
											const offset = shots
												.slice(0, index)
												.reduce((sum, x) => sum + words(x.narration).length, 0);
											const last =
												tokens[offset + words(shot.narration).length - 1];
											const nextSource =
												source.slice(0, tokens[offset].index) +
												text +
												source.slice((last.index ?? 0) + last[0].length);
											if (nextSource.length > 50000) {
												fail("Lời kể vượt 50.000 ký tự.");
												rewrite.current?.close();
												return;
											}
											if (shot.narration !== text)
												update({
													...plan,
													source: nextSource,
													shots: shots.map((s, i) =>
														i === index
															? {
																	...s,
																	narration: text,
																	durationMs: estimateMs(text),
																}
															: s,
													),
												});
											rewrite.current?.close();
										}}
									>
										<label>
											Lời đọc shot {index + 1}
											<textarea
												name="line"
												rows={5}
												required
												maxLength={600}
												defaultValue={shot.narration}
											/>
										</label>
										<small>
											Đổi lời sẽ tính lại thời lượng và yêu cầu duyệt lại ảnh
											của shot này.
										</small>
										<div className={css.row}>
											<button
												type="button"
												className="secondary"
												onClick={() => rewrite.current?.close()}
											>
												Hủy
											</button>
											<button type="submit">Áp dụng lời đọc</button>
										</div>
									</form>
								</dialog>
								<fieldset
									key={shot.id + ":" + shot.durationMs}
									disabled={disabled}
								>
									<div className={css.row}>
										<input
											ref={picker}
											hidden
											type="file"
											aria-label="Bản thu cho shot"
											accept="audio/*"
											onChange={(e) => {
												const file = e.currentTarget.files?.[0];
												e.currentTarget.value = "";
												if (file) void run(() => attach(file));
											}}
										/>
										<button
											type="button"
											disabled={disabled}
											onClick={() => run(() => narrate([shot]))}
										>
											{shot.voiceDigest ? "Tạo lại giọng AI" : "Tạo giọng AI"}
										</button>
										<button
											type="button"
											className="secondary"
											onClick={() => picker.current?.click()}
										>
											{shot.voiceDigest ? "Thay bản thu" : "Thêm bản thu"}
										</button>
										{shot.voiceDigest && (
											<button
												type="button"
												className="secondary"
												onClick={() =>
													edit({
														voiceDigest: undefined,
														durationMs: estimateMs(shot.narration),
													})
												}
											>
												Gỡ bản thu
											</button>
										)}
										<a
											href={
												"/" + path.split("/studio-ai/")[0] + "/ai?tab=speech"
											}
											target="_blank"
											rel="noopener noreferrer"
										>
											Cài đặt giọng đọc ↗
										</a>
										<small>
											{shot.voiceDigest
												? "Thời lượng theo bản thu · Sửa lời hoặc tách shot sẽ gỡ bản thu."
												: "MP3, WAV · 0,5–120 giây · Tối đa 32 MB"}
										</small>
									</div>
									<details className={css.series}>
										<summary>Chỉnh hình ảnh, chuyển động và thời lượng</summary>
										<div className={css.names}>
											{(["chapter", "scene"] as const).map((k) => (
												<label key={k}>
													{k === "chapter" ? "Chương" : "Cảnh"}
													<input
														maxLength={90}
														defaultValue={shot[k]}
														onBlur={(e) => {
															const value = e.target.value.trim() || shot[k];
															e.target.value = value;
															if (value !== shot[k]) edit({ [k]: value });
														}}
													/>
												</label>
											))}
										</div>
										<label>
											Thời lượng (giây)
											<input
												type="number"
												step={0.1}
												min={0.5}
												max={120}
												disabled={!!shot.voiceDigest}
												defaultValue={shot.durationMs / 1000}
												onBlur={(e) => {
													const n = Math.round(Number(e.target.value) * 1000);
													if (n >= 500 && n <= 120000 && n !== shot.durationMs)
														edit({ durationMs: n });
													else e.target.value = String(shot.durationMs / 1000);
												}}
											/>
										</label>
										<label>
											Mô tả hình ảnh
											<textarea
												rows={3}
												value={shot.visual}
												maxLength={480}
												onChange={(e) => edit({ visual: e.target.value })}
											/>
										</label>
										<ShotCast profile={profile} shot={shot} edit={edit} />
										<details className={css.series}>
											<summary>Prompt ảnh · Shot {index + 1}</summary>
											<textarea
												aria-label="Prompt ảnh hoàn chỉnh"
												readOnly
												rows={8}
												value={direction(index)}
											/>
											<button
												type="button"
												className="secondary"
												onClick={async () => {
													try {
														await navigator.clipboard.writeText(
															direction(index),
														);
														fail("");
													} catch {
														fail("Hãy chọn và sao chép prompt trong ô.");
													}
												}}
											>
												Sao chép prompt ảnh
											</button>
										</details>
										<label>
											Chuyển động
											<textarea
												rows={2}
												value={shot.motion}
												maxLength={380}
												onChange={(e) => edit({ motion: e.target.value })}
											/>
										</label>
										<div className={css.row}>
											<button
												type="button"
												className="secondary"
												disabled={
													words(shot.narration).length < 2 ||
													shots.length >= sequenceLimit
												}
												onClick={separate}
											>
												Tách đôi shot
											</button>
											<button
												type="button"
												className="secondary"
												disabled={index + 1 === shots.length}
												onClick={merge}
											>
												Gộp với shot sau
											</button>
										</div>
									</details>
								</fieldset>
							</div>
						</div>
					)}
				</div>
			</div>
			{shot && (
				<section className={css.timeline} aria-label="Timeline phân cảnh">
					<div className={css.row}>
						<b>Timeline · {clock(last?.endMs ?? 0)}</b>
						<small>
							{clock(frames[index].startMs)} · Cảnh {frames[index].sceneNo} ·
							Shot {index + 1}
						</small>
						<button
							type="button"
							disabled={locked}
							onClick={() => {
								if (!playing && index === shots.length - 1) select(0);
								play(!playing);
							}}
						>
							{playing ? "Dừng xem trước" : "▷ Xem trước"}
						</button>
					</div>
					{playing && (
						<div className={css.screen}>
							{shot.image?.clipDigest ? (
								<video
									key={shot.id}
									src={assetUrl(
										apiBase,
										path + "/clip/" + shot.image.clipDigest,
									)}
									muted
									playsInline
									autoPlay
									aria-label="Clip đang phát"
								/>
							) : (
								shot.image && (
									<Frame
										key={shot.image.digest}
										digest={shot.image.digest}
										apiBase={apiBase}
										path={path}
									/>
								)
							)}
							<p>{shot.narration}</p>
						</div>
					)}
					<div className={css.track} ref={track}>
						{frames.map((s, i) => (
							<button
								type="button"
								key={s.id}
								disabled={locked}
								title={s.narration}
								aria-label={"Timeline shot " + (i + 1)}
								aria-pressed={index === i}
								style={{
									flexGrow: s.durationMs,
									flexBasis: Math.max(72, Math.min(230, s.durationMs / 54)),
								}}
								onClick={() => {
									play(false);
									select(i);
								}}
							>
								{s.image?.approved ? "✓ " : ""}
								{s.voiceDigest ? "♫ " : ""}
								{i + 1} · {s.durationMs / 1000}s
							</button>
						))}
					</div>
					<small>
						{shots.filter((s) => s.voiceDigest).length}/{shots.length} shot có
						bản thu · Shot chưa thu phát im lặng
					</small>
				</section>
			)}
			<small>
				Duyệt và lưu tất cả các khung để xuất MP4 trong mục Ảnh phân cảnh.
			</small>
		</div>
	);
}
