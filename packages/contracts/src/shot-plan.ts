import { z } from "zod";
import {
	curiousCast,
	Sequence,
	type SequenceShot,
	SeriesCharacter,
	type SeriesProfile,
	topicPlan,
	words,
} from "./sequence.js";

// Cuts are attached by exact words. They cannot replace the approved narration.
const insert = z.strictObject({
	startsWith: z.string().trim().min(3).max(100),
	visual: z.string().trim().min(3).max(480),
	motion: z.string().trim().min(3).max(380),
});
export const ShotPlan = z.strictObject({
	characters: z
		.array(SeriesCharacter.omit({ id: true, portrait: true }))
		.max(3),
	setting: z.string().trim().max(320),
	look: z.string().trim().max(240),
	lines: z
		.array(
			z.strictObject({
				line: z.int().min(1).max(24),
				location: z.string().trim().max(200),
				people: z.array(z.string().trim().min(1).max(40)).max(3).optional(),
				cuts: z.array(insert).max(3),
			}),
		)
		.max(24),
});
export type ShotPlan = z.infer<typeof ShotPlan>;
const key = (s: string) =>
	s
		.normalize("NFC")
		.toLowerCase()
		.replace(/[^\p{L}\p{N}]+/gu, " ")
		.trim();

function seriesFor(
	previous: SeriesProfile | undefined,
	directions?: ShotPlan,
): SeriesProfile | undefined {
	if (!directions) return previous;
	const { characters, setting, look } = directions;
	const unique = new Set<string>();
	const cast = characters
		.filter((c) => {
			const name = key(c.name);
			if (!name || unique.has(name)) return false;
			unique.add(name);
			return true;
		})
		.map((c) => ({ ...c, id: crypto.randomUUID() }));
	if (!previous && !cast.length && !setting && !look) return undefined;
	return {
		...(previous?.curious ? { curious: true as const } : {}),
		name: previous?.name ?? "",
		cast: previous?.cast ?? "",
		characters:
			previous?.characters?.length || previous?.cast.trim()
				? previous?.characters
				: cast,
		setting: previous?.setting.trim() ? previous.setting : setting,
		look: previous?.look.trim() ? previous.look : look,
	};
}

function castIds(
	profile: SeriesProfile | undefined,
	people: string[] | undefined,
) {
	if (!people) return undefined;
	const ids = new Set<string>();
	for (const name of people) {
		const matches = profile?.characters?.filter(
			(c) => key(c.name) === key(name),
		);
		if (matches?.length !== 1) return undefined;
		ids.add(matches[0].id);
	}
	return [...ids];
}

const numberWord =
	/^(?:\d+|không|một|hai|ba|bốn|năm|sáu|bảy|tám|chín|mười|mươi|lẻ|lăm|tư|mốt)$/iu;
function cutsQuantity(tokens: string[], at: number) {
	const left = key(tokens[at - 1]),
		right = key(tokens[at]);
	const time = /^(giờ|phút|giây)$/u;
	return (
		(numberWord.test(left) &&
			(time.test(right) ||
				/^(năm|kg|km|cm|mét|độ)$/u.test(right) ||
				tokens[at] === "%")) ||
		(numberWord.test(right) &&
			(time.test(left) ||
				(numberWord.test(left) && at >= 2 && time.test(key(tokens[at - 2])))))
	);
}

function splitLine(
	shot: SequenceShot,
	cuts: z.infer<typeof insert>[],
	pace: number,
	visuals: Set<string>,
) {
	const tokens = words(shot.narration);
	const minimum = Math.max(4, Math.ceil(pace * 1.5));
	const accepted: { at: number; visual: string; motion: string }[] = [
		{ at: 0, visual: shot.visual, motion: shot.motion },
	];
	for (const cut of cuts) {
		const phrase = words(cut.startsWith);
		if (
			phrase.length < 2 ||
			phrase.length > 5 ||
			!key(cut.visual) ||
			visuals.has(key(cut.visual))
		)
			continue;
		const hits = tokens.flatMap((_, i) =>
			phrase.every((word, k) => word === tokens[i + k]) ? [i] : [],
		);
		const at = hits[0];
		if (
			hits.length !== 1 ||
			at - accepted[accepted.length - 1].at < minimum ||
			tokens.length - at < minimum
		)
			continue;
		if (cutsQuantity(tokens, at)) continue;
		accepted.push({ at, visual: cut.visual, motion: cut.motion });
		visuals.add(key(cut.visual));
	}
	if (accepted.length === 1) return [shot];
	return accepted.map(({ at, visual, motion }, i) => {
		const end = accepted[i + 1]?.at ?? tokens.length;
		const time = (n: number) =>
			Math.round((shot.durationMs * n) / tokens.length);
		return {
			...shot,
			id: i ? crypto.randomUUID() : shot.id,
			narration: tokens.slice(at, end).join(" "),
			durationMs: time(end) - time(at),
			visual,
			motion,
		};
	});
}

export function directTopic(
	plan: Sequence,
	output: Parameters<typeof topicPlan>[1],
	route?: Sequence["route"],
	references?: Sequence["references"],
	direction?: ShotPlan,
): Sequence {
	const base = topicPlan(plan, output, route, references);
	if (!direction) return base;
	const series = seriesFor(plan.series, direction);
	const visuals = new Set(base.shots.map((s) => key(s.visual)));
	let location: string | undefined;
	const shots = base.shots.flatMap((s, i) => {
		const prev = base.shots[i - 1];
		const same = prev && prev.chapter === s.chapter && prev.scene === s.scene;
		const notes = direction.lines.filter((n) => n.line === i + 1);
		const note = notes.length === 1 ? notes[0] : undefined;
		if (!same) location = undefined;
		if (!location && note?.location) location = note.location;
		const shot = {
			...s,
			location,
			characters:
				castIds(series, note?.people) ??
				curiousCast(series, s.visual).characters,
		};
		return splitLine(shot, note?.cuts ?? [], plan.pace, visuals);
	});
	return Sequence.parse({ ...base, series, shots });
}
