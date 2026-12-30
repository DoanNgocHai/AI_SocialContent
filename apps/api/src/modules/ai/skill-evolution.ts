import { createHash, randomInt, randomUUID } from "node:crypto";
import {
	EvolutionScope,
	SkillFeedback,
	Experiment,
	BlindBallot,
	SampleOutput,
	VideoSkill,
	type FeedbackCode,
} from "@ns/contracts";

const normalize = (s: string) =>
	s
		.normalize("NFC")
		.toLowerCase()
		.replace(/[^\p{L}\p{N}]+/gu, " ")
		.trim();
const hash = (x: unknown) =>
	createHash("sha256").update(JSON.stringify(x)).digest("hex");
const fixes = {
	UNANSWERED_HOOK: [
		"story",
		"Trở lại câu hỏi mở đầu ở phần kết. Trả lời trực tiếp bằng một kết quả có căn cứ.",
	],
	UNSUPPORTED_INFERENCE: [
		"story",
		"Tách quan sát khỏi suy luận. Nêu một phản ví dụ và giới hạn kết luận theo dữ kiện có sẵn.",
	],
	REPEATED_FRAME: [
		"shot",
		"Mỗi khung sau phải cho thấy một thay đổi hoặc thông tin mới. Gộp khung chỉ thay góc máy.",
	],
	BROKEN_CONTINUITY: [
		"shot",
		"Trong cùng cảnh, dùng trạng thái cuối khung trước làm trạng thái đầu khung sau. Giữ người, trang phục, vị trí và hướng chuyển động.",
	],
} as const;
type Defect = keyof typeof fixes;
const routes = {
	WAITING_QUOTA: "OPERATIONS",
	UNAVAILABLE: "OPERATIONS",
	MODEL: "MODEL",
	MISSING_SOURCE: "RESEARCH",
	FACT: "BLOCK",
	RIGHTS: "BLOCK",
	CHANNEL_STYLE: "CHANNEL",
	PERSONAL: "PERSONAL",
	UNKNOWN: "REVIEW",
} as const;
export function visualFeedback(problem: string): FeedbackCode {
	if (
		problem === "consistent" ||
		problem.startsWith("continuity:") ||
		problem.startsWith("location:")
	)
		return "BROKEN_CONTINUITY";
	if (problem === "addsInformation" || problem.startsWith("duplicate:"))
		return "REPEATED_FRAME";
	return "UNKNOWN";
}
export function feedbackRoute(code: FeedbackCode) {
	return code in fixes ? "SKILL" : routes[code as keyof typeof routes];
}

// Local, read-only experiment. Scope and feedback are supplied by the trusted runner.
export function proposeSkill(
	input: EvolutionScope,
	feedback: SkillFeedback[],
	defect: Defect,
) {
	if (!Object.hasOwn(fixes, defect))
		return { next: "KEEP", reason: "not-skill" } as const;
	const scope = EvolutionScope.parse(input);
	const { base } = scope;
	const all = SkillFeedback.array()
		.max(2000)
		.parse(feedback)
		.filter(
			(e) =>
				e.workspaceId === scope.workspaceId &&
				e.channelId === scope.channelId &&
				e.skill.skillId === base.skillId &&
				e.skill.revision === base.revision,
		);
	const events = all.filter((e) => e.domain === scope.domain);
	const blocked = events.filter((e) => feedbackRoute(e.code) === "BLOCK");
	if (blocked.length)
		return {
			next: "BLOCK",
			items: [...new Set(blocked.map((e) => e.itemId))],
		} as const;
	const signals = events.filter(
		(e) => e.code === defect && e.confirmed && normalize(e.topic),
	);
	const uniqueRuns = new Map<string, string>();
	for (const e of signals) {
		const ref = hash([e.itemId, normalize(e.topic)]);
		if (uniqueRuns.has(e.runId) && uniqueRuns.get(e.runId) !== ref)
			return { next: "KEEP", reason: "inconsistent-run" } as const;
		uniqueRuns.set(e.runId, ref);
	}
	const topics = new Set(signals.map((e) => normalize(e.topic)));
	if (
		topics.size < 2 ||
		new Set(signals.map((e) => e.itemId)).size < 2 ||
		new Set(signals.map((e) => e.runId)).size < 2
	)
		return { next: "KEEP", reason: "insufficient-evidence" } as const;
	const [field, addition] = fixes[defect];
	if (base[field].includes(addition))
		return { next: "KEEP", reason: "already-present" } as const;
	const candidate = VideoSkill.safeParse({
		...base,
		revision: base.revision + 1,
		[field]: `${base[field]} ${addition}`,
	});
	if (!candidate.success)
		return { next: "KEEP", reason: "instruction-limit" } as const;
	const proposal = {
		defect,
		field,
		addition,
		scope,
		runIds: [...new Set(signals.map((e) => e.runId))],
		candidate: candidate.data,
		rollback: { skillId: base.skillId, revision: base.revision },
	};
	const seen = new Set(all.map((e) => normalize(e.topic)));

	async function compare(
		config: Experiment,
		generate: (
			job: Experiment["cases"][number] & {
				model: string;
				settingsDigest: string;
				instruction: string;
				field: typeof field;
			},
		) => Promise<string>,
	) {
		const experiment = Experiment.parse(config);
		const { editor, model, settingsDigest, cases, minWins, maxLosses } =
			experiment;
		const target = cases.filter((c) => c.domain === scope.domain);
		if (
			!normalize(editor) ||
			target.length < Math.max(2, minWins) ||
			target.length === cases.length ||
			new Set(cases.map((c) => normalize(c.topic))).size !== cases.length ||
			cases.some((c) => !normalize(c.topic) || seen.has(normalize(c.topic)))
		)
			return { next: "KEEP", reason: "invalid-holdout" } as const;
		const round = randomUUID();
		const mapping = new Map<
			string,
			{ candidate: "A" | "B"; control: boolean; identical: boolean }
		>();
		const cards: { card: string; topic: string; A: string; B: string }[] = [];
		const placement = cases.map(() => randomInt(2));
		for (const [i, c] of cases.entries()) {
			const side = placement[i] === 0 ? "A" : "B";
			const job = { ...c, model, settingsDigest, field };
			const pair =
				side === "A" ? [proposal.candidate, base] : [base, proposal.candidate];
			const render = async (instruction: string) =>
				SampleOutput.parse(await generate({ ...job, instruction }));
			let a: string, b: string;
			try {
				a = await render(pair[0][field]);
				b = await render(pair[1][field]);
			} catch {
				return { next: "KEEP", reason: "generation-failed" } as const;
			}
			const card = randomUUID();
			mapping.set(card, {
				candidate: side,
				control: c.domain !== scope.domain,
				identical: a === b,
			});
			cards.push({ card, topic: c.topic, A: a, B: b });
		}
		const digest = hash([proposal, experiment, round, cards]);
		function decide(reviewer: string, current: EvolutionScope, raw: unknown) {
			const parsed = BlindBallot.safeParse(raw);
			if (
				hash([proposal, experiment, round, cards]) !== digest ||
				!normalize(reviewer) ||
				normalize(reviewer) === normalize(editor) ||
				hash(EvolutionScope.parse(current)) !== hash(scope) ||
				!parsed.success ||
				parsed.data.round !== round
			)
				return { next: "KEEP", reason: "invalid-review" } as const;
			const { votes } = parsed.data;
			if (
				votes.length !== mapping.size ||
				new Set(votes.map((v) => v.card)).size !== mapping.size ||
				votes.some((v) => !mapping.has(v.card))
			)
				return { next: "KEEP", reason: "coverage" } as const;
			let wins = 0,
				losses = 0,
				ties = 0,
				regression = false,
				critical = false;
			for (const vote of votes) {
				const key = mapping.get(vote.card);
				if (!key) throw Error("Invalid card");
				if (vote.critical !== "NONE") critical = true;
				const tie = key.identical || vote.choice === "TIE";
				if (key.control) {
					if (!tie && vote.choice !== key.candidate) regression = true;
					continue;
				}
				if (tie) ties++;
				else if (vote.choice === key.candidate) wins++;
				else losses++;
			}
			const summary = {
				digest,
				wins,
				losses,
				ties,
				regression,
				critical,
				controls: cases.length - target.length,
				reviewDigest: hash([digest, reviewer, votes]),
			};
			if (
				critical ||
				regression ||
				wins < minWins ||
				losses > maxLosses ||
				wins <= losses
			)
				return { ...summary, next: "KEEP" } as const;
			return {
				...summary,
				next: "MANUAL_REVIEW",
				proposal: structuredClone(proposal),
			} as const;
		}
		return { next: "BLIND_REVIEW", round, cards, decide } as const;
	}
	return {
		next: "CANDIDATE",
		proposal: structuredClone(proposal),
		compare,
	} as const;
}
