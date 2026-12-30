import {
	BoardAsset,
	BoardImage,
	BoardView,
	type Sequence,
} from "@ns/contracts";
import { request } from "../../../lib/api";
import { uploadMovie } from "./image-queue";

import { titles, usesTep } from "./tep-catalog";

export { catalog, dewExample, tepDigest, usesTep } from "./tep-catalog";
export { suggest } from "./tep-selection";
export type TepJob = { index: number; asset: number };
export async function placeClips({
	apiBase,
	path,
	plan,
	revision,
	dirty,
	persist,
	signal,
	dynamic = false,
	replace = false,
	jobs,
	stopping,
	report,
}: {
	apiBase: string;
	path: string;
	plan: Sequence;
	revision: number;
	dirty: boolean;
	persist: (draft: Sequence, expected: number) => Promise<number>;
	signal: AbortSignal;
	dynamic?: boolean;
	replace?: boolean;
	jobs: TepJob[];
	stopping: () => boolean;
	report: (s: string) => void;
}) {
	if (!usesTep(plan) || !jobs.length) return;
	let draft = plan;
	let rev = dirty ? await persist(plan, revision) : revision;
	const cache = new Map<string, { digest: string; clipDigest: string }>();
	for (const [k, { index, asset }] of jobs.entries()) {
		if (signal.aborted || stopping()) break;
		const shot = draft.shots[index];
		if (
			!shot ||
			(shot.image && !(replace && dynamic && jobs.length === 1)) ||
			!Number.isInteger(asset) ||
			!titles[asset]
		)
			throw Error("Khung đã đổi. Kiểm tra lại phân cảnh.");
		const label =
			(dynamic ? "Đang dựng Tép " : "Đang lưu clip 2D ") +
			(k + 1) +
			"/" +
			jobs.length +
			" · " +
			titles[asset];
		report(label);
		const check = async () => {
			const current = BoardView.parse(await request(apiBase, path, { signal }));
			const saved = current.board?.sequence?.shots[index];
			if (
				current.revision !== rev ||
				saved?.id !== shot.id ||
				saved.image?.digest !== shot.image?.digest ||
				saved.image?.clipDigest !== shot.image?.clipDigest ||
				saved.durationMs !== shot.durationMs ||
				saved.narration !== shot.narration ||
				saved.voiceDigest !== shot.voiceDigest
			)
				throw Error("Phân cảnh đã đổi ở nơi khác. Hãy tải lại.");
		};
		await check();
		const key = dynamic
			? JSON.stringify([
					asset,
					shot.durationMs,
					shot.voiceDigest,
					shot.voiceDigest ? shot.narration : null,
				])
			: String(asset);
		let pair = cache.get(key);
		if (!pair) {
			const { data, file } = dynamic
				? await (await import("./tep-render")).renderTep(
						apiBase,
						path,
						shot,
						asset,
						signal,
						(p) => report(label + " · " + p + "%"),
					)
				: await readLibrary(asset, signal);
			if (dynamic) await check();
			report("Đang lưu · " + titles[asset]);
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
						signal,
					},
					30000,
				),
			);
			const clipDigest = await uploadMovie(apiBase, path, file, signal);
			pair = { digest, clipDigest };
			cache.set(key, pair);
		}
		if (signal.aborted) return;
		const shots = draft.shots.slice();
		shots[index] = {
			...shot,
			image: {
				...pair,
				approved: false,
				...(shot.image && shot.image.digest !== pair.digest
					? { prior: shot.image.digest }
					: {}),
			},
		};
		draft = { ...draft, shots };
		rev = await persist(draft, rev);
	}
}

async function readLibrary(asset: number, signal: AbortSignal) {
	const local = async (ext: string) => {
		const res = await fetch("/studio/tep/" + asset + "." + ext, {
			signal,
			redirect: "error",
		});
		if (!res.ok)
			throw Error("Không đọc được mẫu hoạt hình. Hãy tải lại Studio.");
		return res;
	};
	const bytes = new Uint8Array(await (await local("jpg")).arrayBuffer());
	const data = btoa(Array.from(bytes, (x) => String.fromCharCode(x)).join(""));
	const file = new File([await (await local("mp4")).blob()], "tep.mp4", {
		type: "video/mp4",
	});
	return { data, file };
}
