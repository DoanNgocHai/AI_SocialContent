import {
	BoardAsset,
	BoardImage,
	BoardView,
	type Sequence,
	type SequenceShot,
} from "@ns/contracts";
import { request } from "../../../lib/api";
import { uploadMovie } from "./image-queue";

export const tepDigest =
	"22afb3667c43605899c80851c8aa30dedc5cc094728006afd9a9ebcb395b7882";
export function usesTep(plan: Sequence) {
	return (
		plan.series?.curious && plan.series.characters?.[0]?.portrait === tepDigest
	);
}
export const titles = [
	"Cốc bị thủng?",
	"Giọt nước bên ngoài",
	"Hai lọ đậy kín",
	"Làm lạnh một lọ",
	"Nước đọng trên lọ lạnh",
	"Hơi nước trong không khí",
	"Lớp không khí lạnh đi",
	"Hơi nước ngưng tụ",
	"Nước từ không khí",
	"Đế lót cốc",
	"Đặt câu hỏi",
	"Quan sát bằng kính lúp",
	"Giải thích",
	"Vui mừng",
];
const dew = [
	[
		"Ủa, cốc bị thủng à? Tép vừa lau khô mà!",
		"Tép nghiêng đầu thắc mắc bên cốc nước đá trên bàn.",
		2640,
	],
	[
		"Nhìn kỹ nhé. Giọt nước này nằm ở mặt ngoài.",
		"Tép nhìn cận cảnh một giọt nước trượt xuống mặt ngoài cốc.",
		2560,
	],
	[
		"Tép có cách thử đây! Hai lọ khô, đều đậy kín. Bên trong chẳng có giọt nước nào.",
		"Tép đứng giữa hai lọ thủy tinh rỗng có nắp vàng và xanh.",
		4290,
	],
	[
		"Tép chỉ làm lạnh lọ bên phải. Đợi một chút xem sao.",
		"Tép làm lạnh lọ nắp xanh bên phải, lọ trái giữ nguyên.",
		3110,
	],
	[
		"Ơ kìa! Chỉ lọ lạnh mới đọng nước. Vậy nước từ đâu ra?",
		"Tép phát hiện giọt nước chỉ xuất hiện bên ngoài lọ nắp xanh.",
		3000,
	],
	[
		"Thủ phạm ở ngay quanh mình. Trong không khí có hơi nước mà mắt mình không nhìn thấy.",
		"Tép soi kính lúp, các chấm sáng minh họa hơi nước trong không khí.",
		3920,
	],
	[
		"Gặp thành lọ lạnh, lớp không khí sát bên cũng lạnh đi.",
		"Sơ đồ cận cảnh không khí tiếp xúc mặt ngoài cốc lạnh.",
		2920,
	],
	[
		"Khi đủ lạnh, hơi nước ngưng tụ thành những giọt nước li ti.",
		"Sơ đồ hơi nước tụ thành giọt ở bên ngoài thành cốc.",
		2980,
	],
	[
		"Vậy là cốc chẳng thủng! Nước bên ngoài cốc đến từ không khí.",
		"Tép chỉ vào cốc đá có nước đọng ở mặt ngoài.",
		2990,
	],
	[
		"Tép cất khăn, lấy đế lót cốc. Lần này thì bàn khô rồi!",
		"Tép đặt đế lót dưới cốc nước đá.",
		3440,
	],
] as const;

export function dewExample(plan: Sequence): Sequence {
	const hero = plan.series?.characters?.[0];
	if (!usesTep(plan) || !hero || plan.shots.length)
		throw Error("Chỉ dùng mẫu này khi chưa chia cảnh.");
	const shots = dew.map(([narration, visual, durationMs], i) => ({
		id: crypto.randomUUID(),
		narration,
		visual,
		durationMs,
		scene: titles[i],
		chapter: "Cốc nước đá",
		motion: "",
		characters: i === 6 || i === 7 ? [] : [hero.id],
	}));
	return {
		pace: plan.pace,
		series: plan.series,
		source: shots.map((s) => s.narration).join(" "),
		shots,
	};
}

// A template is a suggestion, never a replacement for an existing image.
export function suggest(plan: Sequence, s: SequenceShot) {
	const lead = plan.series?.characters?.[0];
	if (
		!usesTep(plan) ||
		!lead ||
		s.image ||
		(s.location?.trim() && !/sân thượng|rooftop/iu.test(s.location))
	)
		return;
	const id = dew.findIndex(
		([text, visual]) => s.narration === text && s.visual === visual,
	);
	const solo = s.characters?.length === 1 && s.characters[0] === lead.id;
	if (
		id >= 0 &&
		!s.motion.trim() &&
		(id === 6 || id === 7 ? s.characters?.length === 0 : solo)
	)
		return id;
	if (!solo) return;
	const cue = [s.visual.trim() || s.narration, s.motion.trim()]
		.join(" ")
		.trim();
	if (/kính lúp|magnifying glass/iu.test(cue)) return 11;
	if (/nhảy cẫng|reo mừng|ăn mừng|jump(s)? for joy/iu.test(cue)) return 13;
	if (/giải thích|explains?|thuyết trình/iu.test(cue)) return 12;
	if (
		/thắc mắc|đặt câu hỏi|wonders?/iu.test(cue) ||
		(!s.motion.trim() && cue.endsWith("?"))
	)
		return 10;
}
export type TepJob = { index: number; asset: number };
export async function placeClips({
	apiBase,
	path,
	plan,
	revision,
	dirty,
	persist,
	signal,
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
	jobs: TepJob[];
	stopping: () => boolean;
	report: (s: string) => void;
}) {
	if (!usesTep(plan) || !jobs.length) return;
	let draft = plan;
	let rev = dirty ? await persist(plan, revision) : revision;
	const cache = new Map<number, { digest: string; clipDigest: string }>();
	for (const [k, { index, asset }] of jobs.entries()) {
		if (signal.aborted || stopping()) break;
		const shot = draft.shots[index];
		if (!shot || shot.image || !Number.isInteger(asset) || !titles[asset])
			throw Error("Khung đã đổi. Kiểm tra lại phân cảnh.");
		report(
			"Đang lưu clip 2D " + (k + 1) + "/" + jobs.length + " · " + titles[asset],
		);
		const current = BoardView.parse(await request(apiBase, path, { signal }));
		if (
			current.revision !== rev ||
			current.board?.sequence?.shots[index]?.id !== shot.id
		)
			throw Error("Phân cảnh đã đổi ở nơi khác. Hãy tải lại.");
		let pair = cache.get(asset);
		if (!pair) {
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
			const data = btoa(
				Array.from(bytes, (x) => String.fromCharCode(x)).join(""),
			);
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
			const file = new File([await (await local("mp4")).blob()], "tep.mp4", {
				type: "video/mp4",
			});
			const clipDigest = await uploadMovie(apiBase, path, file, signal);
			pair = { digest, clipDigest };
			cache.set(asset, pair);
		}
		if (signal.aborted) return;
		const shots = draft.shots.slice();
		shots[index] = { ...shot, image: { ...pair, approved: false } };
		draft = { ...draft, shots };
		rev = await persist(draft, rev);
	}
}
