import { createHash, randomUUID } from "node:crypto";
import {
	DirectionPlan,
	VisualReport,
	Sequence,
	sequenceFrames,
	words,
	estimateMs,
	type ScriptCopy,
	type SequenceShot,
} from "@ns/contracts";

const norm = (s: string) =>
	s
		.normalize("NFC")
		.toLowerCase()
		.replace(/[^\p{L}\p{N}]+/gu, " ")
		.trim();
const checks = [
	"matchesNarration",
	"consistent",
	"plausibleMotion",
	"honestDepiction",
	"addsInformation",
] as const;

export function prepareDirection(
	copy: ScriptCopy,
	opening: string,
	director: string,
	scriptDigest: string,
	hypothetical: boolean,
	input: unknown,
	durations?: number[],
) {
	const plan = DirectionPlan.parse(input);
	const problems = new Set<string>();
	if (plan.lines.length !== copy.length)
		return { next: "DIRECT", issues: ["line-count"] } as const;
	if (
		durations &&
		(durations.length !== copy.length ||
			durations.some((d) => !Number.isSafeInteger(d) || d < 500 || d > 120000))
	)
		return { next: "DIRECT", issues: ["duration"] } as const;
	const roster = new Set(plan.series.characters?.map((person) => person.id));
	const visuals = new Set<string>();
	const shots: SequenceShot[] = [];
	const links: {
		line: number;
		purpose: string;
		cut: string;
		kind: string;
		start: string;
		end: string;
	}[] = [];
	let previous: DirectionPlan["lines"][number] | undefined;
	let lastEnd = "";
	for (const [index, line] of plan.lines.entries()) {
		const tokens = words(copy[index].narration);
		const duration = durations?.[index] ?? estimateMs(copy[index].narration);
		let through = 0,
			elapsed = 0;
		for (const frame of line.frames) {
			const n = shots.length + 1;
			const same =
				previous?.chapter === line.chapter && previous.scene === line.scene;
			if (previous && same && norm(previous.location) !== norm(line.location))
				problems.add(`location:${n}`);
			if (same && norm(lastEnd) !== norm(frame.start))
				problems.add(`continuity:${n}`);
			if (frame.characters.some((id) => !roster.has(id)))
				problems.add(`character:${n}`);
			if (hypothetical && frame.kind === "OBSERVATION")
				problems.add(`hypothesis:${n}`);
			if (n === 1 && frame.visual !== opening) problems.add("opening:1");
			const visual = norm(frame.visual);
			if (!visual || visuals.has(visual)) problems.add(`duplicate:${n}`);
			visuals.add(visual);
			const boundary = frame.through;
			const number =
				/^(?:\d+|không|một|hai|ba|bốn|năm|sáu|bảy|tám|chín|mười|mươi|lẻ|lăm|tư|mốt)$/iu;
			const time = /^(?:giờ|phút|giây)$/iu;
			const left = tokens[boundary - 1] ?? "",
				right = norm(tokens[boundary] ?? "");
			if (
				(number.test(left) && time.test(right)) ||
				(time.test(left) &&
					number.test(tokens[boundary - 2] ?? "") &&
					number.test(right)) ||
				(number.test(left) &&
					number.test(right) &&
					time.test(tokens[boundary - 2] ?? ""))
			)
				problems.add(`time-split:${n}`);
			const endMs = Math.round((duration * frame.through) / tokens.length);
			if (frame.through <= through || frame.through > tokens.length)
				problems.add(`boundary:${n}`);
			if (endMs - elapsed < 500) problems.add(`too-short:${n}`);
			links.push({
				line: index + 1,
				purpose: frame.purpose,
				cut: frame.cut,
				kind: frame.kind,
				start: frame.start,
				end: frame.end,
			});
			shots.push({
				id: randomUUID(),
				chapter: line.chapter,
				scene: line.scene,
				location: line.location,
				characters: frame.characters,
				visual: frame.visual,
				motion: frame.motion,
				narration: tokens.slice(through, frame.through).join(" "),
				durationMs: endMs - elapsed,
			});
			lastEnd = frame.end;
			previous = line;
			elapsed = endMs;
			through = frame.through;
		}
		if (through !== tokens.length) problems.add(`incomplete-line:${index + 1}`);
	}
	if (problems.size) return { next: "DIRECT", issues: [...problems] } as const;
	const sequence = Sequence.parse({
		source: copy.map((c) => c.narration).join(" "),
		series: plan.series,
		pace: 4,
		shots,
	});
	const frames = sequenceFrames(shots).map((shot, i) => ({
		...shot,
		...links[i],
	}));
	const digest = createHash("sha256")
		.update(
			JSON.stringify([
				"direction@1",
				scriptDigest,
				director,
				plan,
				durations ?? null,
			]),
		)
		.digest("hex");
	const script = {
		mode: "topic",
		shots: plan.lines.map(({ chapter, scene, frames }, i) => ({
			chapter,
			scene,
			narration: copy[i].narration,
			visual: frames[0].visual,
			motion: frames[0].motion,
		})),
	};
	return { next: "REVIEW", digest, script, frames, sequence } as const;
}

export function inspectVisual(
	digest: string,
	count: number,
	director: string,
	reviewer: string,
	raw: unknown,
) {
	const result = VisualReport.safeParse(raw);
	if (
		!norm(reviewer) ||
		norm(director) === norm(reviewer) ||
		!result.success ||
		result.data.digest !== digest
	)
		return undefined;
	const rows = result.data.findings;
	if (
		rows.length !== count ||
		new Set(rows.map((r) => r.frame)).size !== count ||
		rows.some((r) => r.frame > count)
	)
		return undefined;
	return rows.flatMap((row) =>
		checks
			.filter((k) => !row[k])
			.map((problem) => ({
				at: `frame ${row.frame}`,
				problem,
				fix: row.fix ?? "Kiểm tra lại khung và hai khung liền kề.",
				blocking: true,
				route: "DIRECT" as const,
			})),
	);
}
