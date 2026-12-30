import {
	BoardAsset,
	BoardImage,
	BoardView,
	curiousCast,
	imageDirection,
	type Sequence,
	type SequenceShot,
} from "@ns/contracts";
import { request } from "../../../lib/api";
import {
	type ApprovedOmni,
	closeVideoBatch,
	flowSession,
	generateLocal,
} from "../flow/flow-local";
import { photo } from "../media/studio-media";
import { dewMovement } from "./tep-catalog";

// A full portrait can overpower the requested action in an insert shot.
function needsIdentity(shot: SequenceShot) {
	return !/\b(?:hands? only|no (?:visible )?faces?|faceless|face (?:is )?(?:hidden|out of frame)|insert shot|sleeve and (?:left |right )?hand|(?:close[- ]?up|detail|macro) (?:of |on )?(?:[\w'’]+ ){0,4}(?:hands?|fingers?|wrists?))\b|chỉ thấy tay|không (?:lộ|thấy) mặt|cận cảnh bàn tay/iu.test(
		shot.visual,
	);
}
// Only explicitly named, identical casts may share a reference. An old
// unapproved frame must never leave Studio on a subsequent batch.
export function castReference(
	plan: Sequence,
	index: number,
	fresh: ReadonlySet<string>,
) {
	const ids = plan.shots[index]?.characters;
	if (!ids?.length || !needsIdentity(plan.shots[index])) return;
	const matches = plan.shots
		.slice(0, index)
		.filter(
			(s) =>
				s.image &&
				needsIdentity(s) &&
				s.characters?.length === ids.length &&
				ids.every((id) => s.characters?.includes(id)),
		);
	return (
		matches.find((s) => s.image?.approved) ??
		matches.find((s) => fresh.has(s.id))
	);
}
export function portraitFor(plan: Sequence, index: number) {
	const shot = plan.shots[index];
	if (!shot || !plan.series?.curious || !needsIdentity(shot)) return;
	const lead = plan.series.characters?.[0];
	const ids =
		shot.characters ??
		curiousCast(plan.series, shot.visual.trim() || shot.narration).characters;
	if (!lead?.portrait || !ids?.includes(lead.id)) return;
	return lead.portrait;
}
const referenceHint =
	"Create a NEW shot. Match only identity and wardrobe. Recompose the camera angle, pose and props to follow the First frame instruction.";
export function clipPrompt(shot: SequenceShot, fallback?: string) {
	const movement =
		shot.motion.trim() ||
		dewMovement(shot) ||
		fallback?.trim() ||
		"Keep the camera steady. Animate only subtle natural movement already implied by the first frame.";
	return (
		"One continuous vertical shot. Preserve the subjects, clothing, setting and lighting of the first frame. No cuts, new subjects, text or dialogue. " +
		movement
	);
}
export async function uploadMovie(
	apiBase: string,
	path: string,
	file: File,
	signal?: AbortSignal,
) {
	return BoardAsset.parse(
		await request(
			apiBase,
			path + "/clip",
			{
				method: "POST",
				headers: { "Content-Type": "video/mp4", "X-NextSocial": "1" },
				body: file,
				signal,
			},
			60000,
		),
	).digest;
}
type QueueOptions = {
	omni?: ApprovedOmni;
	movement?: string;
	kind: "image" | "video";
	limit: number;
	apiBase: string;
	path: string;
	planPath: string;
	plan: Sequence;
	revision: number;
	dirty: boolean;
	jobs: readonly { i: number; id: string; prompt: string }[];
	signal: AbortSignal;
	stopping: () => boolean;
	report: (message: string) => void;
	select: (index: number) => void;
	persist: (draft: Sequence, revision: number) => Promise<number>;
};
export async function verifiedBytes(data: string, digest: string) {
	const bytes = Uint8Array.from(atob(data), (c) => c.charCodeAt(0));
	const hash = await crypto.subtle.digest("SHA-256", bytes);
	if (
		Array.from(new Uint8Array(hash), (v) =>
			v.toString(16).padStart(2, "0"),
		).join("") !== digest
	)
		throw Error("Ảnh gốc không khớp với bản đã lưu.");
	return bytes;
}

export async function runMediaQueue({
	omni,
	movement,
	kind,
	limit,
	apiBase,
	path,
	planPath,
	plan,
	revision,
	dirty,
	jobs,
	signal,
	stopping,
	report,
	select,
	persist,
}: QueueOptions) {
	const video = kind === "video";
	if (
		limit !== 0 &&
		(!video || jobs.length !== 1 || ![10, 20, 50].includes(limit))
	)
		throw Error("Chỉ đặt giới hạn credit cho một clip.");

	if (
		omni &&
		(!video ||
			limit !== 0 ||
			!omni.confirmed ||
			jobs.length !== omni.seconds.length ||
			omni.seconds.some((n) => !Number.isInteger(n) || n < 3 || n > 10) ||
			omni.seconds.reduce((a, b) => a + b, 0) !== omni.total ||
			jobs.some(({ i }) => plan.shots[i]?.image?.clipDigest))
	)
		throw Error("Dự toán đã thay đổi. Hãy xác nhận lại lô clip.");
	let draft = plan,
		rev = revision;

	report("Kiểm tra kết nối Flow…");
	const session = await flowSession();
	if (!session)
		throw Error(
			"Chưa kết nối Google Flow. Mở Studio tại https://localhost:44409 và kiểm tra scripts/start-gflow.ps1.",
		);
	if (signal.aborted || stopping()) return;
	if (omni && !session.omni)
		throw Error("Cần cập nhật dịch vụ Flow local để dùng Omni 360p.");
	if (dirty) rev = await persist(draft, rev);
	const batch =
		jobs.length > 1 && (video ? session.videoBatch : session.batch)
			? (omni?.id ?? crypto.randomUUID())
			: undefined;
	const fresh = new Set<string>();
	// Only keep verified references within this run. Board revisions are still checked for every shot.
	const references = new Map<string, string>();
	function remember(digest: string, data: string) {
		if (references.size >= 8)
			references.delete(references.keys().next().value ?? "");
		references.set(digest, data);
	}
	let openVideo = false;
	try {
		for (const [step, job] of jobs.entries()) {
			if (signal.aborted || stopping()) break;
			const { i, prompt } = job;
			const row = draft.shots[i];
			if (!row || row.id !== job.id)
				throw Error("Phân cảnh đã đổi. Hãy tải lại.");
			const portrait = video ? undefined : portraitFor(draft, i);
			const anchor =
				video || portrait ? undefined : castReference(draft, i, fresh);
			const sourceImage = video
				? row.image
				: portrait
					? { digest: portrait }
					: anchor?.image;
			const instruction =
				anchor || portrait ? referenceHint + "\n" + prompt : prompt;
			if (instruction.length > 1600)
				throw Error(
					"Rút gọn mô tả ảnh ở shot " + (i + 1) + " để dùng ảnh tham chiếu.",
				);
			select(i);
			report(
				(video ? "Đang tạo clip " : "Đang tạo ảnh ") +
					(step + 1) +
					"/" +
					jobs.length +
					" · Shot " +
					(i + 1),
			);
			async function checkBinding() {
				const current = BoardView.parse(
					await request(apiBase, path, { signal }),
				);
				const board = current.board,
					sequence = board?.sequence;
				const saved = sequence?.shots[i];
				const bound =
					sequence && !video && !portrait
						? castReference(sequence, i, fresh)
						: undefined;
				if (
					!board ||
					!sequence ||
					!saved ||
					current.revision !== rev ||
					saved.id !== job.id ||
					(omni &&
						(saved.durationMs !== row.durationMs || saved.image?.clipDigest)) ||
					(!video && portraitFor(sequence, i) !== portrait) ||
					bound?.id !== anchor?.id ||
					bound?.image?.digest !== anchor?.image?.digest ||
					saved.image?.digest !== row.image?.digest
				)
					throw Error(
						"Phân cảnh đã đổi ở nơi khác. Tải lại để xem phiên bản mới nhất.",
					);
				if (video) {
					if (
						!saved.image?.approved ||
						clipPrompt(saved, board.skills.production?.motion) !== prompt
					)
						throw Error("Ảnh hoặc chuyển động đã đổi. Hãy kiểm tra lại.");
				} else if (
					imageDirection(
						sequence,
						i,
						board.style,
						board.continuity,
						board.skills.production,
					) !== prompt
				) {
					throw Error("Chỉ dẫn ảnh đã thay đổi. Hãy kiểm tra lại phân cảnh.");
				}
			}
			await checkBinding();
			if (signal.aborted || stopping()) return;
			let image = "";
			if (
				video &&
				(!row.image?.approved || clipPrompt(row, movement) !== prompt)
			)
				throw Error("Duyệt ảnh trước khi tạo clip.");
			if (sourceImage) image = references.get(sourceImage.digest) ?? "";
			if (sourceImage && !image) {
				const source = BoardImage.parse(
					await request(
						apiBase,
						path + "/image/" + sourceImage.digest,
						{ signal },
						30000,
					),
				);
				const bytes = await verifiedBytes(source.data, sourceImage.digest);
				image =
					source.mime === "image/jpeg" && source.data.length <= 320000
						? source.data
						: await photo(new Blob([bytes], { type: source.mime }));
				remember(sourceImage.digest, image);
				if (signal.aborted || stopping()) return;
			}
			// The local bridge has six transport slots. Bind results to the immutable shot ID.
			openVideo = video && !!batch;
			const file = await generateLocal(
				planPath,
				{
					kind,
					slot: i % 6,
					batch,
					last: batch ? step === jobs.length - 1 : undefined,
					id: crypto.randomUUID(),
					prompt: instruction,
					image: video ? image : "",
					reference: anchor || portrait ? image : undefined,
					omni: omni ? { ...omni, index: step } : undefined,
					limit: omni?.seconds[step] ?? limit,
				},
				signal,
			);
			if (signal.aborted) return;
			if (step === jobs.length - 1) openVideo = false;
			// A second tab can edit the scene during generation. Discard stale results before upload.
			await checkBinding();
			if (signal.aborted) return;
			const updated = draft.shots.slice();
			if (video && row.image) {
				report("Đang lưu clip · Shot " + (i + 1));
				const clipDigest = await uploadMovie(apiBase, path, file, signal);
				updated[i] = { ...row, image: { ...row.image, clipDigest } };
			} else {
				const data = await photo(file);
				const { digest } = BoardAsset.parse(
					await request(
						apiBase,
						path + "/image",
						{
							method: "POST",
							headers: {
								"Content-Type": "application/json",
								"X-NextSocial": "1",
							},
							body: JSON.stringify(
								BoardImage.parse({ mime: "image/jpeg", data }),
							),
							signal: signal,
						},
						30000,
					),
				);
				if (signal.aborted) return;
				if (batch && row.characters?.length && data.length <= 320000) {
					await verifiedBytes(data, digest);
					remember(digest, data);
				}
				updated[i] = {
					...row,
					image: {
						digest,
						approved: false,
						prior:
							row.image?.digest === digest
								? row.image.prior
								: row.image?.digest,
					},
				};
			}
			if (signal.aborted) return;
			draft = { ...draft, shots: updated };
			rev = await persist(draft, rev);
			if (!video) fresh.add(row.id);
		}
	} finally {
		if (openVideo && batch) await closeVideoBatch(planPath, batch);
	}
}
